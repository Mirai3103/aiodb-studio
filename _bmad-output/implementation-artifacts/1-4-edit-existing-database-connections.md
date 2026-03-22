# Story 1.4: Edit Existing Database Connections

Status: done

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

## Story

As a developer,
I want to edit an existing saved connection definition,
so that I can keep my connection settings accurate as environments change.

## Acceptance Criteria

1. Given an existing saved connection, when I open it in edit mode, then the current connection metadata is preloaded into the form, and I can update the relevant fields for the selected engine.
2. Given I change saved connection details, when I save the edited connection, then the updated definition replaces the previous version, and any associated stored credentials can be updated without exposing secret values in the UI.
3. Given the edited values are invalid, when I submit or test the form, then the form shows inline validation and recoverable error feedback, and I can continue editing from the same dialog state.

## Tasks / Subtasks

- [x] Add edit entry points from the in-workspace connection list (AC: 1)
  - [x] Add an edit action for each connection row in `frontend/src/components/workspace/ConnectionList.tsx`.
  - [x] Lift selected-connection state in `frontend/src/routes/index.tsx` and open `ConnectionFormDialog` in edit mode.
  - [x] Preserve current workspace context (no route change, no full-screen takeover).

- [x] Extend `ConnectionFormDialog` to support create + edit modes (AC: 1, 2, 3)
  - [x] Add props for `mode`, `initialConnection`, and mode-aware title/CTA labels.
  - [x] Preload editable fields from selected connection DTO while keeping secure defaults for password fields.
  - [x] Preserve existing validation behavior (`validateForm`, `mapBackendError`, `focusFirstError`) and maintain user-entered values after validation failures.

- [x] Wire save behavior for updates through existing backend contract (AC: 2)
  - [x] Pass `connectionID` in `SaveConnectionRequest` when editing so service update path is used.
  - [x] Ensure edited save replaces list entry via `upsertConnectionList` and does not append duplicates.
  - [x] Keep secret-handling behavior safe: no plaintext secret values rendered in list or diagnostic messages.

- [x] Keep test-connection placeholder behavior intact for Story 1.6 handoff (AC: 3)
  - [x] Keep current `Test Connection` action as validation-only placeholder in Story 1.4.
  - [x] Ensure edit-mode validation and error recovery matches create-mode UX.

- [x] Add tests for edit-mode behavior and regressions (AC: 1, 2, 3)
  - [x] Add backend tests in `internal/connections/service_test.go` for update semantics (existing `connectionID`, createdAt preservation, updated fields persistence, secret-ref behavior when rememberSecret changes).
  - [x] Add frontend tests in `frontend/src/components/workspace/connection-form-logic.test.ts` or adjacent component tests for prefill, mode switching, validation persistence, and list replacement on save.
  - [x] Run verification commands: `env GOCACHE=/tmp/go-build GOMODCACHE=/tmp/go-mod go test ./internal/...`, `env GOCACHE=/tmp/go-build GOMODCACHE=/tmp/go-mod go test ./...`, `bun test`, `bun run lint`, `bun run build`.

## Dev Notes

### Story Intent

Story 1.4 extends the already-shipped create flow into a true edit flow without changing the workspace-centric UX. Reuse existing service contracts and form logic from Story 1.3; avoid introducing parallel edit-only codepaths.

### Story Foundation (Epic Context)

- Epic 1 focuses on secure, reusable connection workflows before schema/query work.
- Story 1.4 implements FR2 + FR11 and should directly build on Story 1.2 (secure persistence) and Story 1.3 (create UI/service wiring).
- Follow-up dependency: Story 1.5 delete flow should operate on the same connection list and identity model.

### Previous Story Intelligence (1.3)

- `ConnectionFormDialog` already contains engine-specific field rendering, inline validation, focus-to-first-error logic, and save wiring to `SaveConnection`.
- `WorkspaceRoute` already holds list-loading logic (`ListConnections`) and post-save list updates via `upsertConnectionList`.
- Service update behavior already exists in `internal/connections/service.go` (`ConnectionID` present -> update existing metadata with `CreatedAt` preservation).
- Current test placeholder for `Test Connection` explicitly defers real connection testing to Story 1.6; do not scope-creep into live test/open behavior here.

### Architecture Compliance Requirements

- Keep Wails service methods as the only UI/backend boundary (`SaveConnection`, `GetConnection`, `ListConnections`), no local HTTP layer.
- Keep bridge payloads DTO-based and secret-safe; do not send plaintext secret values across logs/UI-only state.
- Maintain model separation: app-state SQLite metadata (`internal/appstate`), secret storage (`internal/secrets`), connection domain service (`internal/connections`).

### Frontend Requirements and Guardrails

- Keep interaction inside the same workspace route (`frontend/src/routes/index.tsx`), aligned with UX-DR1 and UX-DR4.
- Edit mode must preload current metadata (name/driver/host/port/database/user/ssl mode) while treating password as write-only input.
- Dialog should remain keyboard-usable and preserve values on validation errors exactly as in create mode.

### Backend Requirements and Guardrails

- Reuse `SaveConnection` update path instead of adding a separate edit RPC.
- Preserve identity and timestamps correctly during update (`connectionID` stable, `createdAt` preserved, `updatedAt` refreshed).
- Secret update behavior must remain explicit and safe:
  - no secret value exposure in DTOs
  - storage failures remain redacted (`secure storage operation failed`)
  - existing secret reference behavior remains deterministic when editing without new password input.

### File Structure Guidance

- Primary frontend touch points:
  - `frontend/src/routes/index.tsx`
  - `frontend/src/components/workspace/ConnectionList.tsx`
  - `frontend/src/components/workspace/ConnectionFormDialog.tsx`
  - `frontend/src/components/workspace/connection-form-logic.ts`
  - `frontend/src/components/workspace/connection-form-logic.test.ts`
- Primary backend touch points:
  - `internal/connections/service.go`
  - `internal/connections/service_test.go`
- Bridge usage:
  - `frontend/bindings/github.com/Mirai3103/aiodb-studio/connectionservice.js`
  - `frontend/bindings/github.com/Mirai3103/aiodb-studio/internal/connections/models.js`

### Scope Boundaries

- In scope:
  - open saved connection in edit mode
  - prefilled form editing and save-update behavior
  - validation/recovery parity with create flow
  - update-focused backend/frontend tests
- Out of scope:
  - delete flow (Story 1.5)
  - real connection test/open lifecycle (Story 1.6)
  - favorites/recents (Story 1.7)
  - SQLite file-picking UX enhancements beyond existing input model (Story 1.8)

### References

- [Source: _bmad-output/planning-artifacts/epics.md - Story 1.4 acceptance criteria]
- [Source: _bmad-output/planning-artifacts/epics.md - FR2, FR11, UX-DR1, UX-DR4, UX-DR18]
- [Source: _bmad-output/planning-artifacts/architecture.md - Wails boundary, DTO and security constraints]
- [Source: _bmad-output/planning-artifacts/ux-design-specification.md - workspace-first interaction model]
- [Source: _bmad-output/implementation-artifacts/1-3-create-new-database-connections.md]
- [Source: frontend/src/components/workspace/ConnectionFormDialog.tsx]
- [Source: frontend/src/routes/index.tsx]
- [Source: internal/connections/service.go]
- [Source: _bmad-output/implementation-artifacts/sprint-status.yaml]

## Dev Agent Record

### Agent Model Used

GPT-5 Codex

### Debug Log References

- 2026-03-22: Loaded `bmad-create-story` workflow and auto-selected first backlog story `1-4-edit-existing-database-connections` from sprint status.
- 2026-03-22: Analyzed epics, architecture, UX, prior Story 1.3 output, and live repository files to build implementation guardrails.
- 2026-03-22: Generated story context and updated sprint tracking status for Story 1.4 to `ready-for-dev`.
- 2026-03-22: Started `bmad-dev-story`, moved sprint status `1-4-edit-existing-database-connections` from `ready-for-dev` to `in-progress`, and implemented edit-mode workflow across list, route, and dialog surfaces.
- 2026-03-22: Added and ran failing-first tests for update semantics (`internal/connections/service_test.go`) and edit form prefill (`connection-form-logic.test.ts`), then implemented minimal changes to satisfy them.
- 2026-03-22: Verified with `env GOCACHE=/tmp/go-build GOMODCACHE=/tmp/go-mod go test ./internal/...`, `env GOCACHE=/tmp/go-build GOMODCACHE=/tmp/go-mod go test ./...`, `bun test`, `bun run lint`, and `bun run build`.

### Completion Notes List

- Added edit actions in `ConnectionList` and route-level selection/mode state so a saved connection opens directly in edit mode within the same workspace context.
- Extended `ConnectionFormDialog` with `create`/`edit` modes, prefilled edit-state initialization, mode-specific copy, and update-save behavior by passing `connectionId`.
- Added `buildEditFormState` in `connection-form-logic.ts` to normalize edit defaults and keep passwords write-only by default.
- Hardened update timestamp behavior in `internal/connections/service.go` so rapid updates still produce forward-moving persisted `updatedAt` values in SQLite-backed storage.
- Added backend and frontend tests covering edit/update semantics, secret reference behavior, and list upsert/preload behavior.

### File List

- `_bmad-output/implementation-artifacts/1-4-edit-existing-database-connections.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `frontend/src/components/workspace/ConnectionFormDialog.tsx`
- `frontend/src/components/workspace/ConnectionList.tsx`
- `frontend/src/components/workspace/connection-form-logic.ts`
- `frontend/src/components/workspace/connection-form-logic.test.ts`
- `frontend/src/routes/index.tsx`
- `internal/connections/service.go`
- `internal/connections/service_test.go`

### Change Log

- 2026-03-22: Added Story 1.4 context file and advanced sprint status to `ready-for-dev`.
- 2026-03-22: Implemented Story 1.4 edit-connection workflow, added update-guardrail tests, and validated all required Go/Bun checks; story moved to `review`.
