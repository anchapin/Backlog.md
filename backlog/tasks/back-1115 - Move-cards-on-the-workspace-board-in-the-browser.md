---
id: BACK-1115
title: Move cards on the workspace board in the browser
status: In Progress
assignee:
  - '@claude'
created_date: '2026-12-24T16:32:51Z'
updated_date: '2026-12-24T16:46:34Z'
field_updated_at:
  status: '2026-12-24T16:46:34.177Z'
  assignee: '2026-12-24T16:46:34.177Z'
  content: '2026-12-24T16:46:34.177Z'
labels: []
dependencies: []
references:
  - https://github.com/MrLesk/Backlog.md/issues/1383
  - src/web/components/WorkspaceBoard.tsx
  - src/core/workspace-board.ts
modified_files:
  - README.md
  - src/core/workspace-board.ts
  - src/web/components/WorkspaceBoard.tsx
  - src/web/components/BoardColumn.tsx
  - src/test/workspace-board.test.ts
  - src/test/web-workspace-overview.test.tsx
ordinal: 686000
workflow_history:
  - at: '2026-12-24T16:32:52Z'
    status: To Do
  - at: '2026-12-24T16:46:34Z'
    from: To Do
    status: In Progress
    checked: {ac: [1, 2, 3, 4, 5], dod: [1, 2, 3]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The Board of All tasks shows the tasks of every workspace project but only reads, so a person has to open each task to change its status (GitHub issue 1383). A card should move to another column by dragging it. The projects can use different statuses, so a card can only move to the columns of its own project. Reordering inside a column, moving several cards at once and moving cards on the shared board in the terminal are not part of this task.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Dropping a card on a column that its project has changes the task to that project's own status, also in a joined column such as Done/Completed
- [x] #2 While a card is dragged, the columns its project does not have are dimmed and do not take it
- [x] #3 The move changes the task of the project the card names, also when two projects use the same task ID
- [x] #4 Moving a task with unchecked acceptance criteria to the last status of its project asks first, as on the board of one project
- [x] #5 A move that fails shows the reason, and a card from another branch cannot be dragged
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 bun run check:types passes when TypeScript touched
- [x] #2 bun run check . passes when formatting/linting touched
- [x] #3 bun test (or scoped test) passes
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add statusIn to the merged columns in core: the status a project has in a column. Test it with the columnOf test.
2. Let WorkspaceBoard drag its cards with the drag events of TaskCard and the drop events of BoardColumnFrame, and dim the columns the project does not have.
3. Move the task with the move request of the project board, in the card's own project, then refresh the workspace.
4. Test the drag with two projects that use the same task ID, and check it in a browser.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Cards on the Board of All tasks can be dragged to the columns their own project has. The task gets that project's own status, so a drop on Done/Completed writes the one its project uses. Other columns are dimmed and take nothing, and no project's configuration changes.

The move uses the request that already moves cards on the board of one project. All tasks only reads its projects, so the project is opened before the move, and the workspace refreshes after it. A moved card goes to the end of its project's cards in the column.

Verified by dragging in Chromium with two projects that have different statuses and the same task ID. Moving several cards at once, reordering and the terminal board are left out.
<!-- SECTION:FINAL_SUMMARY:END -->
