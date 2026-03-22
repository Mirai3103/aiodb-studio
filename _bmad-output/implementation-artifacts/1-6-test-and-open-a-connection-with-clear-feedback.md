# Story 1.6: Test and Open a Connection with Clear Feedback

Status: done

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

## Story

As a developer,
I want to test a connection before opening it and see clear status feedback,
so that I can confidently connect or recover from configuration errors.

## Acceptance Criteria

1. Given a filled connection form or a saved connection, when I run `Test Connection`, then the app shows a distinct in-progress state followed by success or failure feedback, and failure messaging stays actionable with retry or edit options.
2. Given a successful connection test, when I open the connection, then the workspace shows that connection as active, and the product is ready for schema exploration in the same workspace context.

## Tasks / Subtasks

- [x] Add backend test/open contracts and DTOs for connection lifecycle (AC: 1, 2)
  - [x] Extend `internal/connections/dto.go` with explicit bridge-safe request/response DTOs for `TestConnection` and `OpenConnection` using `camelCase` fields.
  - [x] Add service methods in `internal/connections/service.go` to validate input, resolve stored secret references when needed, and return normalized success/failure payloads.
  - [x] Expose new exported Wails methods on `ConnectionService` in `connection_service.go` and regenerate `frontend/bindings/**` (never hand-edit generated bindings).
- [x] Introduce minimal adapter boundary for connection testing (AC: 1, 2)
  - [x] Add a small connection tester interface in `internal/connections` so service logic is testable without real network DBs.
  - [x] Implement an initial tester wiring that supports `postgres`, `mysql`, and `sqlite` with deadline/timeout controls and normalized errors.
  - [x] Ensure secure handling: no plaintext secret values in logs, DTOs, or UI-facing error text.
- [x] Replace frontend test placeholder with real async test flow (AC: 1)
  - [x] Update `frontend/src/components/workspace/ConnectionFormDialog.tsx` so `Test Connection` calls backend and renders clear running/success/failure state.
  - [x] Keep create/edit dialog context intact; users must recover in place without route changes.
  - [x] Preserve existing validation path (`validateForm`, `mapBackendError`, `firstFieldError`) and clear state transitions when input changes.
- [x] Add open-connection flow and active-connection state in workspace (AC: 2)
  - [x] Add open action in `frontend/src/components/workspace/ConnectionList.tsx` and wire it in `frontend/src/routes/index.tsx`.
  - [x] Track an active connection in route-level workspace state and reflect it in visible surfaces (header/status/list badge) without leaving the workspace.
  - [x] On open failures, surface actionable feedback with `Retry`, `Copy Error`, and `Edit Connection` entry points.
- [x] Ensure failure paths are recoverable and non-disruptive (AC: 1, 2)
  - [x] Keep unrelated connections and workspace UI usable while a test/open action fails.
  - [x] Normalize backend errors so driver-native details do not leak across the bridge.
  - [x] Keep UX states distinct: idle, running, success, failure.
- [x] Add regression tests for backend and frontend behavior (AC: 1, 2)
  - [x] Backend tests in `internal/connections/service_test.go` for: successful test/open, invalid input, unsupported driver, secret resolution failures, and redacted storage errors.
  - [x] Frontend tests in `frontend/src/components/workspace/connection-form-logic.test.ts` and/or component tests for running/success/failure state transitions and active-connection updates.
  - [x] Run verification commands: `env GOCACHE=/tmp/go-build GOMODCACHE=/tmp/go-mod go test ./internal/...`, `env GOCACHE=/tmp/go-build GOMODCACHE=/tmp/go-mod go test ./...`, `bun test`, `bun run lint`, `bun run build`.

## Dev Notes

### Story Intent

Story 1.6 is the first real connection lifecycle runtime step beyond metadata CRUD. It replaces the current frontend-only test placeholder with a true backend-backed test/open flow while preserving workspace continuity.

### Story Foundation (Epic Context)

- Epic 1 targets secure and reusable connection workflows before schema/query features.
- Story 1.6 implements FR4 + FR8 and should directly build on Story 1.3 (create), Story 1.4 (edit), and Story 1.5 (delete).
- Story 2.1 depends on reliable open-connection state from this story.

### Previous Story Intelligence (1.5)

- Story 1.5 completed end-to-end connection deletion with safe secret cleanup and deterministic list updates.
- Workspace interactions remain route-local in `frontend/src/routes/index.tsx`; keep this same in-place model for test/open.
- Secret handling posture is established: redact secure-store failures and never expose secret values.
- Regression approach from Story 1.5 should be reused: backend unit tests + frontend behavior tests + full Go/Bun verification.

### Current Codebase Reality (Important)

- `ConnectionFormDialog` currently uses a test placeholder (`setTimeout` + static message), not backend connection testing.
- `ConnectionService` currently exposes `SaveConnection`, `GetConnection`, `ListConnections`, and `DeleteConnection`; no test/open method exists yet.
- `internal/connections` currently has metadata + secret reference lifecycle logic, but no runtime DB connectivity abstraction.
- `workspace_service.go` currently exposes shell info only; active-connection runtime state is not yet implemented.
- `internal/drivers` package does not exist yet in this repository; implement minimally without broad architecture expansion.

### Architecture Compliance Requirements

- Keep Wails exported service methods as the only frontend/backend boundary; do not add HTTP endpoints.
- Use explicit DTOs with `camelCase` bridge fields and direct success payloads; use normal error returns for failures.
- Keep metadata and secrets separated. Resolve secrets only in backend runtime operations and redact secure-storage errors.
- Preserve model boundaries: persistence record != domain model != bridge DTO.
- Keep users in the same workspace context for test/open and recovery interactions (UX-DR1, UX-DR4, UX-DR8).

### Backend Requirements and Guardrails

- Add test/open behavior in `internal/connections` first; avoid scattering connection-runtime logic across unrelated root files.
- Ensure test/open paths support:
  - form-supplied unsaved connection details,
  - saved connection by `connectionId`,
  - supported drivers `postgres`, `mysql`, `sqlite`,
  - timeout/cancellation-safe execution.
- Normalize errors before returning to UI:
  - unsupported driver and validation errors should be explicit,
  - secret-store failures remain redacted (`secure storage operation failed` style),
  - avoid surfacing raw DSN/password/secret refs in returned messages.

### Frontend Requirements and Guardrails

- Replace the existing `Test Connection` placeholder with real async state transitions and actionable failure surfaces.
- Keep keyboard flow intact in `ConnectionFormDialog` (focus on first error, no forced context reset).
- Add an explicit open action for saved rows and reflect active connection state in the same workspace view.
- Keep the interface stable during errors: no route changes and no full-screen takeover.

### File Structure Guidance

- Primary backend touch points:
  - `connection_service.go`
  - `internal/connections/dto.go`
  - `internal/connections/service.go`
  - `internal/connections/service_test.go`
  - optionally `internal/connections` helper files for tester/driver contracts
- Primary frontend touch points:
  - `frontend/src/components/workspace/ConnectionFormDialog.tsx`
  - `frontend/src/components/workspace/ConnectionList.tsx`
  - `frontend/src/components/workspace/connection-form-logic.ts`
  - `frontend/src/routes/index.tsx`
  - frontend tests near workspace components/logic
- Generated artifacts:
  - `frontend/bindings/**` after Wails binding regeneration

### Scope Boundaries

- In scope:
  - real `Test Connection` lifecycle with running/success/failure feedback,
  - open saved connection and mark workspace active connection context,
  - actionable recovery UX (`Retry`, `Copy Error`, `Edit Connection`),
  - regression tests for backend + frontend state behavior.
- Out of scope:
  - schema browsing/rendering implementation (Epic 2),
  - favorites/recents workflows (Story 1.7),
  - SQLite UX polish beyond connect/test behavior (Story 1.8),
  - query execution/result rendering workflows (Epic 3+).

### References

- [Source: _bmad-output/planning-artifacts/epics.md - Story 1.6 acceptance criteria]
- [Source: _bmad-output/planning-artifacts/epics.md - FR4, FR8]
- [Source: _bmad-output/planning-artifacts/architecture.md - API & Communication Patterns, Frontend Architecture, Backend Domain Boundaries]
- [Source: _bmad-output/planning-artifacts/ux-design-specification.md - ConnectionFormDialog, ExecutionAndErrorStatusSurfaces, workspace continuity guidance]
- [Source: _bmad-output/implementation-artifacts/1-5-delete-saved-database-connections.md]
- [Source: connection_service.go]
- [Source: internal/connections/service.go]
- [Source: internal/connections/dto.go]
- [Source: frontend/src/components/workspace/ConnectionFormDialog.tsx]
- [Source: frontend/src/routes/index.tsx]
- [Source: _bmad-output/implementation-artifacts/sprint-status.yaml]

## Dev Agent Record

### Agent Model Used

GPT-5 Codex

### Debug Log References

- 2026-03-22: Loaded `bmad-create-story` workflow and auto-selected first backlog story `1-6-test-and-open-a-connection-with-clear-feedback` from sprint status.
- 2026-03-22: Analyzed epics, PRD, architecture, UX specification, project context, and Story 1.4/1.5 implementation artifacts for continuity requirements.
- 2026-03-22: Inspected current repository code paths and confirmed connection test/open contracts are not yet implemented.
- 2026-03-22: Generated Story 1.6 context and prepared sprint tracking update to `ready-for-dev`.
- 2026-03-22: Started `bmad-dev-story`, moved sprint tracking for `1-6-test-and-open-a-connection-with-clear-feedback` to `in-progress`, and implemented backend `TestConnection`/`OpenConnection` contracts.
- 2026-03-22: Added runtime connection tester abstraction with PostgreSQL/MySQL/SQLite support, timeout-aware ping behavior, and sanitized error normalization.
- 2026-03-22: Exposed new Wails service methods and regenerated `frontend/bindings/**` to consume typed bridge APIs.
- 2026-03-22: Replaced frontend test placeholder with real async connection test flow and implemented open-connection + active-connection workspace state with retry/copy/edit recovery actions.
- 2026-03-22: Executed verification: `go test ./internal/...`, `go test ./...`, `bun test`, `bun run lint`, and `bun run build`.

### Completion Notes List

- Implemented `TestConnection` and `OpenConnection` service contracts with explicit DTOs and exported Wails methods.
- Added `ConnectionTester` abstraction and SQL-backed tester implementation using `pgx`, `mysql`, and `sqlite` drivers with timeout-aware ping and sanitized errors.
- Added backend regression tests for test/open success and failure paths, including secret-resolution redaction behavior.
- Replaced dialog-level mock testing with real backend-backed async test behavior (running/success/failure feedback).
- Added workspace open-connection action, active-connection indicator, and inline recovery actions (`Retry`, `Copy Error`, `Edit Connection`) without route transitions.
- Regenerated frontend bindings and passed all required Go/Bun validation commands.

### File List

- `connection_service.go`
- `internal/connections/dto.go`
- `internal/connections/service.go`
- `internal/connections/service_test.go`
- `internal/connections/tester.go`
- `frontend/src/components/workspace/ConnectionFormDialog.tsx`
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
- `frontend/bindings/github.com/wailsapp/wails/v3/internal/eventcreate.ts`
- `go.mod`
- `go.sum`
- `_bmad-output/implementation-artifacts/1-6-test-and-open-a-connection-with-clear-feedback.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`

### Change Log

- 2026-03-22: Implemented Story 1.6 test/open lifecycle across backend and frontend; added regression tests and regenerated Wails bindings; story advanced to `review`.
