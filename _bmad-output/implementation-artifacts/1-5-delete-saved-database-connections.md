# Story 1.5: Delete Saved Database Connections

Status: done

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

## Story

As a developer,
I want to delete a saved connection definition I no longer need,
so that my connection list stays accurate and uncluttered.

## Acceptance Criteria

1. Given an existing saved connection, when I choose to delete it and confirm the action, then the saved connection definition is removed from the reusable connection list, and any linked local metadata references are cleaned up appropriately.
2. Given I delete a connection that is not currently active, when the deletion completes, then the rest of the workspace remains usable, and other saved connections are unaffected.
3. Given the deleted connection has associated secret storage entries, when deletion is finalized, then secret references are removed or invalidated safely, and no secret values are exposed during the process.

## Tasks / Subtasks

- [x] Add backend delete contract for connections and secret cleanup (AC: 1, 3)
  - [x] Extend `internal/connections/repository.go` `Repository` interface with `DeleteByID(ctx, connectionID)` and implement SQLite deletion in `SQLiteRepository`.
  - [x] Add `DeleteConnection(ctx, connectionID)` on `internal/connections/service.go` that:
  - [x] loads existing metadata, returns not-found errors consistently, and performs best-effort-or-fail-fast secret handling explicitly.
  - [x] removes metadata record and invalidates/deletes existing `SecretRef` with redacted storage errors.
  - [x] Add exported Wails method on `ConnectionService` for delete so bindings can be consumed by frontend.
- [x] Add frontend delete affordance and confirmation flow in the workspace list (AC: 1, 2, 3)
  - [x] Add a `Delete` action to each row in `frontend/src/components/workspace/ConnectionList.tsx` beside `Edit`.
  - [x] Keep deletion inside the workspace route context in `frontend/src/routes/index.tsx` (no route transitions or full-screen takeover).
  - [x] Add lightweight confirmation UX (inline confirm state or dialog) that clearly names the connection and supports keyboard submit/cancel.
  - [x] On successful delete, update local list state by removing only the targeted connection and preserve surrounding workspace state.
- [x] Preserve secret safety and non-disruptive failure behavior (AC: 2, 3)
  - [x] Ensure delete errors are surfaced as recoverable UI feedback without leaking secret values.
  - [x] Ensure deletion of one connection does not clear/alter other connection rows or cached state.
  - [x] Keep behavior deterministic when deleting a connection whose secret is already missing from secure store.
- [x] Add regression tests for delete lifecycle end-to-end at service/UI logic levels (AC: 1, 2, 3)
  - [x] Backend tests in `internal/connections/service_test.go` for:
  - [x] metadata deletion success path,
  - [x] secret deletion handling (present, missing, and storage failure),
  - [x] not-found behavior.
  - [x] Repository tests (new or expanded) for `DeleteByID` SQL behavior and row removal verification.
  - [x] Frontend tests for confirmation flow and list-state removal behavior (`ConnectionList` and/or route logic tests).
  - [x] Run verification commands: `env GOCACHE=/tmp/go-build GOMODCACHE=/tmp/go-mod go test ./internal/...`, `env GOCACHE=/tmp/go-build GOMODCACHE=/tmp/go-mod go test ./...`, `bun test`, `bun run lint`, `bun run build`.

## Dev Notes

### Story Intent

Story 1.5 adds destructive lifecycle management for saved connections while preserving the same workspace-first interaction model established in Stories 1.3 and 1.4.

### Story Foundation (Epic Context)

- Epic 1 focuses on secure, low-friction connection lifecycle in a persistent desktop workspace.
- Story 1.5 implements FR3 and directly follows Story 1.4 edit support.
- Story 1.6 depends on stable list and identity behavior from create/edit/delete flows.

### Previous Story Intelligence (1.4)

- Edit mode currently works via route-level dialog state in `frontend/src/routes/index.tsx` and row actions in `frontend/src/components/workspace/ConnectionList.tsx`.
- Save/update contract already flows through `SaveConnection` and list-state updates use `upsertConnectionList` from `connection-form-logic`.
- `internal/connections/service.go` already handles secret lifecycle on update; delete flow should reuse the same safety posture (redacted storage errors and no secret value leakage).
- Story 1.4 moved `1-4-edit-existing-database-connections` to `review`; this story should avoid refactoring those surfaces broadly and instead add delete-specific paths.

### Current Codebase Reality (Important)

- There is no connection delete contract in `Repository` or `Service` yet.
- Existing backend surface includes `SaveConnection`, `GetConnection`, `ListConnections`, and `ResolveSecret`.
- Connection metadata is stored in app-state SQLite (`internal/appstate/migrations/0001_initial.sql`), with secret material referenced by `secret_ref` and stored via `internal/secrets`.
- The workspace shell currently drives list loading and modal state from `frontend/src/routes/index.tsx`; keep that integration style for this story.

### Architecture Compliance Requirements

- Keep Wails service methods as the frontend/backend boundary; do not add local HTTP endpoints.
- Keep metadata and secrets separated: metadata row deletion must not expose or serialize secret material.
- Keep all DTO and error flows bridge-safe and stable; redact secure storage failures.
- Preserve workspace continuity: delete should be an in-place action (UX-DR1, UX-DR4) with clear and recoverable feedback (UX-DR8).

### Backend Requirements and Guardrails

- Extend repository contract minimally for deletion rather than introducing alternate persistence paths.
- Delete flow must handle:
  - connection exists with secret reference,
  - connection exists without secret reference,
  - connection missing,
  - secret already absent in secure storage.
- Error shape should remain actionable and safe:
  - not found should be explicit and test-covered,
  - secure storage issues should remain redacted (`secure storage operation failed` pattern).

### Frontend Requirements and Guardrails

- Add delete affordance without destabilizing existing row layout and edit action.
- Confirmation interaction must prevent accidental destructive clicks and remain keyboard-accessible.
- Keep users in the same workspace context and avoid modal branching beyond a focused confirm step.
- After deletion, list rendering and the rest of workspace scaffolding should remain intact.

### File Structure Guidance

- Primary backend touch points:
  - `internal/connections/repository.go`
  - `internal/connections/service.go`
  - `internal/connections/service_test.go`
  - `greetservice.go` or dedicated Wails-facing service file if delete exposure is added there
- Primary frontend touch points:
  - `frontend/src/components/workspace/ConnectionList.tsx`
  - `frontend/src/routes/index.tsx`
  - `frontend/src/components/workspace/connection-form-logic.ts` (only if shared list update helpers are expanded)
  - related frontend tests near existing workspace component tests
- Generated artifacts:
  - consume updated generated bindings in `frontend/bindings/**`; do not hand-edit generated files

### Scope Boundaries

- In scope:
  - delete saved connection from workspace list with explicit confirmation,
  - backend metadata + secret cleanup behavior,
  - error-safe and recoverable UX,
  - targeted regression tests for delete lifecycle.
- Out of scope:
  - connection test/open behavior (Story 1.6),
  - favorites/recents behavior (Story 1.7),
  - SQLite connection UX enhancements beyond deletion semantics (Story 1.8),
  - schema/query workspace features (Epics 2-5).

### References

- [Source: _bmad-output/planning-artifacts/epics.md - Epic 1 / Story 1.5 acceptance criteria]
- [Source: _bmad-output/planning-artifacts/prd.md - FR3, NFR6, NFR8, NFR9, NFR19]
- [Source: _bmad-output/planning-artifacts/architecture.md - Data Architecture, Authentication & Security, API & Communication Patterns]
- [Source: _bmad-output/planning-artifacts/ux-design-specification.md - workspace continuity and in-place recovery principles]
- [Source: _bmad-output/implementation-artifacts/1-3-create-new-database-connections.md]
- [Source: _bmad-output/implementation-artifacts/1-4-edit-existing-database-connections.md]
- [Source: internal/connections/service.go]
- [Source: internal/connections/repository.go]
- [Source: internal/appstate/migrations/0001_initial.sql]
- [Source: _bmad-output/implementation-artifacts/sprint-status.yaml]

## Dev Agent Record

### Agent Model Used

GPT-5 Codex

### Debug Log References

- 2026-03-22: Loaded `bmad-create-story` workflow and auto-selected first backlog story `1-5-delete-saved-database-connections` from sprint status.
- 2026-03-22: Analyzed epics, PRD, architecture, UX specification, project context, and previous Story 1.3/1.4 implementation artifacts.
- 2026-03-22: Inspected live repository connection domain (`service`, `repository`, `secrets`, workspace route/list components) and confirmed delete contract is not yet implemented.
- 2026-03-22: Generated Story 1.5 implementation context and updated sprint tracking status to `ready-for-dev`.
- 2026-03-22: Implemented backend delete contract (`Repository.DeleteByID`, `Service.DeleteConnection`) with secret redaction and missing-secret tolerant behavior.
- 2026-03-22: Exposed delete through Wails `ConnectionService` and regenerated `frontend/bindings/**`.
- 2026-03-22: Added workspace delete action + confirmation and deterministic list removal behavior in route/list logic.
- 2026-03-22: Added backend and frontend regression tests, then validated with Go tests + Bun test/lint/build.

### Completion Notes List

- Delete lifecycle is implemented end-to-end: repository/service/bridge/frontend action flow.
- Secret deletion is safe and deterministic: missing secret entries do not fail deletion, storage failures are redacted.
- Workspace continuity is preserved: deletion is confirmed in-place and only removes the targeted row from local state.
- Validation passed: `go test ./internal/...`, `go test ./...`, `bun test`, `bun run lint`, `bun run build`.

### File List

- `connection_service.go`
- `internal/connections/repository.go`
- `internal/connections/service.go`
- `internal/connections/repository_test.go`
- `internal/connections/service_test.go`
- `frontend/src/components/workspace/ConnectionList.tsx`
- `frontend/src/components/workspace/connection-form-logic.ts`
- `frontend/src/components/workspace/connection-form-logic.test.ts`
- `frontend/src/routes/index.tsx`
- `frontend/bindings/github.com/Mirai3103/aiodb-studio/connectionservice.ts`
- `frontend/bindings/github.com/Mirai3103/aiodb-studio/index.ts`
- `frontend/bindings/github.com/Mirai3103/aiodb-studio/internal/connections/index.ts`
- `frontend/bindings/github.com/Mirai3103/aiodb-studio/internal/connections/models.ts`
- `frontend/bindings/github.com/Mirai3103/aiodb-studio/models.ts`
- `frontend/bindings/github.com/Mirai3103/aiodb-studio/workspaceservice.ts`
- `frontend/bindings/github.com/wailsapp/wails/v3/internal/eventdata.d.ts`
- `_bmad-output/implementation-artifacts/1-5-delete-saved-database-connections.md`

### Change Log

- 2026-03-22: Added Story 1.5 context file and advanced sprint status from `backlog` to `ready-for-dev`.
- 2026-03-22: Implemented Story 1.5 delete connection lifecycle, regenerated bindings, added regression tests, and advanced status to `review`.
