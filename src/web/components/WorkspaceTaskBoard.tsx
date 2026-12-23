import { useState } from "react";
import { needsCompletionOverride } from "../../core/task-completion";
import type { WorkspaceOverviewTask } from "../../core/workspace";
import { createStatusResolver, mergeStatuses } from "../../utils/terminal-status";
import { useBrowserAccess } from "../contexts/BrowserAccessContext";
import { useI18n } from "../contexts/I18nContext";
import { useWorkspace } from "../contexts/WorkspaceContext";
import { ApiClient } from "../lib/api";
import type { WorkspaceProjectView } from "../lib/workspace-overview";
import AcceptanceCriteriaProgress from "./AcceptanceCriteriaProgress";
import OpenQuestionsMark from "./OpenQuestionsMark";
import PriorityBars from "./PriorityBars";
import { ProjectMark } from "./ProjectMark";
import StatusMark from "./StatusMark";
import StoredDate from "./StoredDate";
import { compareDueDates } from "./TaskColumn";
import TaskLink from "./TaskLink";
import TaskTags from "./TaskTags";
import { CalendarIcon } from "./ui/icons";

interface WorkspaceBoardTask {
	project: WorkspaceProjectView;
	/** The project's name with its parents, as the List shows it. */
	attribution: string;
	task: WorkspaceOverviewTask;
}

/** The project's own spelling of a column, or undefined when the project does not configure it. */
function ownStatus({ project }: WorkspaceBoardTask, column: string): string | undefined {
	const statuses = project.overview?.workflow ?? [];
	const status = createStatusResolver(statuses)(column);
	return statuses.includes(status) ? status : undefined;
}

function WorkspaceTaskCard({ project, attribution, task }: WorkspaceBoardTask) {
	const { t } = useI18n();
	return (
		<TaskLink
			task={task}
			overviewProject={project.id}
			draggable={false}
			className="block rounded-[10px] border border-line bg-surface p-3 shadow-2xs hover:border-ink-3 focus-ring"
		>
			<span className="flex items-center gap-2">
				<PriorityBars priority={task.priority} priorities={project.priorities} />
				<span className="min-w-0 font-mono text-xs font-medium text-ink-3 wrap-anywhere">{task.id}</span>
				<span className="ml-auto flex shrink-0 items-center gap-2">
					<OpenQuestionsMark task={task} />
					<AcceptanceCriteriaProgress task={task} density="card" />
				</span>
			</span>
			<span className="mt-1.5 block text-[13px] font-medium leading-snug text-ink wrap-anywhere">{task.title}</span>
			<span className="mt-2 flex flex-wrap gap-1 empty:hidden">
				<TaskTags task={task} />
			</span>
			<span className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-line-soft pt-1.5 text-[11px] text-ink-3">
				<span className="inline-flex min-w-0 items-center gap-1 text-ink-2" title={attribution}>
					<ProjectMark id={project.id} />
					<span className="min-w-0 wrap-anywhere">{attribution}</span>
				</span>
				{task.dueDate && (
					<span className="inline-flex items-center gap-1">
						<CalendarIcon className="size-3 shrink-0 text-ink-3" />
						<span>
							{`${t("common.duePrefix")} `}
							<StoredDate value={task.dueDate} dateFormat={project.overview?.dateFormat} />
						</span>
					</span>
				)}
			</span>
		</TaskLink>
	);
}

/**
 * The tasks of several projects in one set of status columns, by due date. A card can move to any column that its own
 * project configures; the other columns dim during the drag and do not take it.
 * The columns come from `projects`, so they stay in place while a search or a filter narrows `tasks`.
 */
export default function WorkspaceTaskBoard({
	projects,
	tasks,
}: {
	projects: WorkspaceProjectView[];
	tasks: WorkspaceBoardTask[];
}) {
	const { t } = useI18n();
	const { canWrite } = useBrowserAccess();
	const workspace = useWorkspace();
	const [dragged, setDragged] = useState<WorkspaceBoardTask | null>(null);
	const [dragOver, setDragOver] = useState<string | null>(null);
	const [moveError, setMoveError] = useState<string | null>(null);
	const workflows = projects.map((project) => project.overview?.workflow ?? []);
	// A task can hold a status its project does not configure. Those columns come after the configured ones.
	const columns = mergeStatuses([[...mergeStatuses(workflows), ...tasks.map(({ task }) => task.status)]]);
	const resolveColumn = createStatusResolver(columns);

	const endDrag = () => {
		setDragged(null);
		setDragOver(null);
	};
	const moveTask = async (item: WorkspaceBoardTask, status: string) => {
		const { project, task } = item;
		const force = needsCompletionOverride(task, status, project.overview?.workflow ?? [], task.status);
		if (force && !window.confirm(t("taskDetails.confirmIncomplete"))) return;
		setMoveError(null);
		try {
			const client = new ApiClient({ projectId: project.id });
			// The workspace page only reads its projects, so a project is opened before its first change.
			await client.openProject();
			const { failures } = await client.moveTasks({ taskIds: [task.id], targetStatus: status, ...(force && { force }) });
			if (failures[0]) setMoveError(`${item.attribution} ${task.id}: ${failures[0].reason}`);
			workspace?.refreshAll();
		} catch (error) {
			setMoveError(error instanceof Error ? error.message : t("board.failedToMove"));
		}
	};

	return (
		<>
			{moveError && (
				<div role="alert" className="rounded-control bg-blocked-bg px-4 py-3 text-sm text-blocked">
					{moveError}
				</div>
			)}
			<div className="grid grow auto-cols-[minmax(15rem,1fr)] grid-flow-col items-start gap-3 overflow-x-auto pb-3">
				{columns.map((status) => {
					const columnTasks = tasks.filter(({ task }) => resolveColumn(task.status) === status)
						.sort((a, b) => compareDueDates(a.task, b.task));
					const workflow = workflows.find((statuses) => statuses.includes(status)) ?? [];
					const target = dragged ? ownStatus(dragged, status) : undefined;
					return (
						<section
							key={status}
							aria-label={status}
							className={`flex min-h-24 min-w-0 flex-col gap-2 rounded-panel border p-2 transition-opacity ${
								target && dragOver === status ? "border-accent-strong bg-hover" : "border-line-soft bg-surface-2/70"
							} ${dragged && !target ? "opacity-40" : ""}`}
							onDragOver={(event) => {
								if (!target) return;
								event.preventDefault();
								setDragOver(status);
							}}
							onDragLeave={(event) => {
								if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragOver(null);
							}}
							onDrop={(event) => {
								if (!dragged || !target) return;
								event.preventDefault();
								endDrag();
								if (resolveColumn(dragged.task.status) !== status) void moveTask(dragged, target);
							}}
						>
							<div className="flex h-8 items-center gap-1.5 px-1">
								<StatusMark status={status} statuses={workflow} decorative />
								<h2 className="min-w-0 text-[13px] font-semibold text-ink wrap-anywhere">{status}</h2>
								<span className="rounded-chip border border-line-soft bg-surface px-1.5 py-0.5 font-mono text-[11px] font-medium leading-none text-ink-3">
									{columnTasks.length}
								</span>
							</div>
							{columnTasks.map((item) => (
								<div
									key={`${item.project.id}:${item.task.id}`}
									// A task read from another branch cannot be changed here.
									draggable={canWrite && !item.task.branch}
									onDragStart={(event) => {
										event.dataTransfer.setData("text/plain", item.task.id);
										event.dataTransfer.effectAllowed = "move";
										setDragged(item);
									}}
									onDragEnd={endDrag}
								>
									<WorkspaceTaskCard {...item} />
								</div>
							))}
							{columnTasks.length === 0 && <p className="py-2 text-center text-xs text-ink-3">{t("board.emptyColumn")}</p>}
						</section>
					);
				})}
			</div>
		</>
	);
}
