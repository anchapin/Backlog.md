---
id: BACK-1109
title: Show a Board layout on the workspace All tasks page
status: In Progress
assignee:
  - '@anchapin'
created_date: '2026-12-23T16:53:34Z'
updated_date: '2026-12-23T17:23:47Z'
field_updated_at:
  status: '2026-12-23T16:55:27.810Z'
  content: '2026-12-23T17:23:47.692Z'
labels:
  - web
dependencies: []
references:
  - https://github.com/MrLesk/Backlog.md/issues/1367
modified_files:
  - src/utils/terminal-status.ts
  - src/web/components/WorkspaceTaskBoard.tsx
  - src/web/components/SuperprojectTasksView.tsx
  - src/web/components/TaskColumn.tsx
  - src/test/web-workspace-overview.test.tsx
  - README.md
type: feature
ordinal: 681000
workflow_history:
  - at: '2026-12-23T16:53:35Z'
    status: To Do
  - at: '2026-12-23T16:55:27Z'
    from: To Do
    status: In Progress
  - at: '2026-12-23T16:55:28Z'
    checked: {ac: [1, 2, 3, 4]}
  - at: '2026-12-23T17:05:02Z'
    checked: {dod: [1]}
  - at: '2026-12-23T17:05:02Z'
    checked: {dod: [2]}
  - at: '2026-12-23T17:05:03Z'
    checked: {dod: [3]}
  - at: '2026-12-23T17:23:47Z'
    checked: {ac: [5, 6, 7, 8]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
In a workspace, All tasks has List and Flow layouts but no Board, so a person with several projects cannot see all of them in status columns at once. Requested in #1367 as a follow-up to phase 2 of #1069. Projects can have different statuses, so a card moves only between the columns its own project configures. Adding a missing column to a project from this board is left for a separate decision.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 All tasks in a workspace offers a Board layout next to List and Flow
- [x] #2 Projects that use the same status name share a column, and each project keeps its configured column order
- [x] #3 Each card shows its project and opens the task in that project
- [x] #4 Search, Ready, Waiting for you and the project filter apply to the Board
- [x] #5 A card can be dragged to any column its own project configures, and the task is saved in that project
- [x] #6 A column the card's project does not configure dims during the drag and takes nothing, and no project's columns change
- [x] #7 Finishing a task with unchecked criteria asks first, and a refused move shows its reason
- [x] #8 Cards in a column are ordered by due date across projects
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 bun run check:types passes when TypeScript touched
- [x] #2 bun run check . passes when formatting/linting touched
- [x] #3 bun test (or scoped test) passes
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Merge the configured statuses of several projects into one ordered column list.
2. Add a board that shows each task under its status with its project, ordered by due date.
3. Move a dragged card through its own project's move endpoint, only to a status that project configures.
4. Offer the board as a third layout on the workspace All tasks page, using the page's existing filters.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Checked in a browser with a built binary and a two-project workspace. Waiting for maintainer approval in #1367 before a PR is opened.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added a Board layout to the workspace All tasks page. Projects share a column when they use the same status name. A card can be dragged between the columns its own project configures; other columns dim and take nothing. Checked with a DOM test and by dragging cards in a browser in a workspace where one project has no Review column and the root has its own task. Adding a missing column from the board is a possible follow-up.
<!-- SECTION:FINAL_SUMMARY:END -->
