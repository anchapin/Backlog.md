import { type DragEvent, useState } from "react";
import { needsCompletionOverride } from "../../core/task-completion";
import type { WorkspaceOverviewTask } from "../../core/workspace";
import { mergeWorkspaceBoardColumns } from "../../core/workspace-board";
import type { Task } from "../../types";
import { createTaskHierarchy } from "../../utils/task-subtasks";
import { BrowserAccessProvider } from "../contexts/BrowserAccessContext";
import { useI18n } from "../contexts/I18nContext";
import { useWorkspace } from "../contexts/WorkspaceContext";
import { ApiClient } from "../lib/api";
import { sortTasksForStatus } from "../lib/lanes";
import { type SubtaskLevels, type TaskNesting, useSubtaskLevelsByProject } from "../lib/task-nesting";
import type { WorkspaceProjectView } from "../lib/workspace-overview";
import { BoardColumnFrame, BoardColumnGrid, EmptyColumnText } from "./BoardColumn";
import TaskCard from "./TaskCard";
import { useOpenTask } from "./TaskLink";

interface WorkspaceBoardProps {
	/** The projects the project filter keeps, in workspace order. */
	projects: WorkspaceProjectView[];
	/** The tasks all filters keep, each with its project. */
	visibleRows: ReadonlyArray<{ project: WorkspaceProjectView; task: WorkspaceOverviewTask }>;
	/** Whether the search, Ready or Waiting for you hides tasks of a project; see TaskNesting. */
	isFiltered: boolean;
	/** The name of a project as the List shows it. */
	projectName: (project: WorkspaceProjectView) => string;
}

/** A project that has tasks, with what its cards need. */
interface BoardProject {
	id: string;
	name: string;
	statuses: string[];
	priorities?: string[];
	dateFormat: string;
	nesting: TaskNesting;
	visibleTasks: Task[];
}

/**
 * The Board layout of All tasks: the tasks of several projects in shared status columns. A card can be dragged to the
 * columns that its own project has. Board is the board of one project, where cards can also be reordered and selected.
 */
export default function WorkspaceBoard({ projects, visibleRows, isFiltered, projectName }: WorkspaceBoardProps) {
	const { t } = useI18n();
	const workspace = useWorkspace();
	const subtaskLevelsOf = useSubtaskLevelsByProject();
	const [dragged, setDragged] = useState<{ project: BoardProject; task: Task } | null>(null);
	const [dragOverColumn, setDragOverColumn] = useState<number | null>(null);
	const [moveError, setMoveError] = useState<string | null>(null);

	const boardProjects = projects.flatMap((project): BoardProject[] => {
		const { overview, allTasks, priorities } = project;
		// A project without tasks, often the workspace root, must not add columns for statuses nobody uses. This looks at
		// all its tasks, not at the visible ones, so a search does not change the columns.
		if (!overview || !allTasks?.length) return [];
		const visibleTasks = visibleRows.filter((row) => row.project.id === project.id).map((row) => row.task);
		return [
			{
				id: project.id,
				name: projectName(project),
				statuses: overview.workflow,
				priorities,
				dateFormat: overview.dateFormat,
				nesting: { all: createTaskHierarchy(allTasks), visible: createTaskHierarchy(visibleTasks), isFiltered },
				visibleTasks,
			},
		];
	});

	const columns = mergeWorkspaceBoardColumns(boardProjects.map((project) => project.statuses));
	const tasksInColumn = ({ statuses, visibleTasks }: BoardProject, column: number): Task[] => {
		const tasks = visibleTasks.filter((task) => columns.columnOf(task.status, statuses) === column);
		// The tasks of one project in one column all have the same status.
		return tasks[0] ? sortTasksForStatus(tasks, tasks[0].status, statuses) : [];
	};

	const endDrag = () => {
		setDragged(null);
		setDragOverColumn(null);
	};

	const moveTask = async (project: BoardProject, task: Task, targetStatus: string) => {
		const force = needsCompletionOverride(task, targetStatus, project.statuses, task.status);
		if (force && !window.confirm(t("taskDetails.confirmIncomplete"))) return;
		setMoveError(null);
		try {
			const client = new ApiClient({ projectId: project.id });
			// All tasks only reads its projects, so a project has to be opened before it is changed.
			await client.openProject();
			const { failures } = await client.moveTasks({ taskIds: [task.id], targetStatus, ...(force && { force }) });
			if (failures[0]) setMoveError(`${project.name} ${task.id}: ${failures[0].reason}`);
			workspace?.refreshAll();
		} catch (error) {
			setMoveError(error instanceof Error ? error.message : t("board.failedToMove"));
		}
	};

	/** The drop handlers of a column for the dragged card, or none when the card cannot move there. */
	const dropEventsOf = (column: number) => {
		if (!dragged) return undefined;
		const { project, task } = dragged;
		const targetStatus = columns.statusIn(column, project.statuses);
		if (targetStatus === null || columns.columnOf(task.status, project.statuses) === column) return undefined;
		return {
			onDragOver: (event: DragEvent) => {
				event.preventDefault();
				setDragOverColumn(column);
			},
			onDragLeave: (event: DragEvent) => {
				if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragOverColumn(null);
			},
			onDrop: (event: DragEvent) => {
				event.preventDefault();
				endDrag();
				void moveTask(project, task, targetStatus);
			},
		};
	};

	return (
		<>
			{moveError && (
				<div role="alert" className="mb-4 rounded-control bg-blocked-bg px-4 py-3 text-sm text-blocked">
					{moveError}
				</div>
			)}
			<BoardColumnGrid>
				{columns.titles.map((title, column) => {
					const cardGroups = boardProjects
						.map((project) => ({ project, tasks: tasksInColumn(project, column) }))
						.filter(({ tasks }) => tasks.length > 0);
					const count = cardGroups.reduce((total, { tasks }) => total + tasks.length, 0);
					return (
						<BoardColumnFrame
							key={title}
							title={title}
							columnTitles={columns.titles}
							count={count}
							dropEvents={dropEventsOf(column)}
							isDropTarget={dragOverColumn === column}
							isDimmed={dragged !== null && columns.statusIn(column, dragged.project.statuses) === null}
						>
							<div className="space-y-2">
								{cardGroups.map(({ project, tasks }) => (
									// Two projects can use the same task ID. The links of the cards take their project from this provider.
									<BrowserAccessProvider key={project.id} projectId={project.id}>
										<ProjectCards
											project={project}
											tasks={tasks}
											subtaskLevels={subtaskLevelsOf(project.id)}
											onDragStart={(task) => setDragged({ project, task })}
											onDragEnd={endDrag}
										/>
									</BrowserAccessProvider>
								))}
								{count === 0 && <EmptyColumnText>{t("board.emptyColumn")}</EmptyColumnText>}
							</div>
						</BoardColumnFrame>
					);
				})}
			</BoardColumnGrid>
		</>
	);
}

/** The cards of one project in one column. A component of its own, so useOpenTask reads the provider around it. */
function ProjectCards({
	project,
	tasks,
	subtaskLevels,
	onDragStart,
	onDragEnd,
}: {
	project: BoardProject;
	tasks: Task[];
	subtaskLevels: SubtaskLevels;
	onDragStart: (task: Task) => void;
	onDragEnd: () => void;
}) {
	const openTask = useOpenTask();
	return tasks.map((task) => (
		<TaskCard
			key={task.id}
			task={task}
			project={project}
			onOpenTask={openTask}
			nesting={project.nesting}
			statuses={project.statuses}
			subtaskLevels={subtaskLevels}
			priorities={project.priorities}
			dateFormat={project.dateFormat}
			onDragStart={() => onDragStart(task)}
			onDragEnd={onDragEnd}
		/>
	));
}
