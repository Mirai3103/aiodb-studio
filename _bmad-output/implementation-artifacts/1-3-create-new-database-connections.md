# Story 1.3: Create New Database Connections

Status: done

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

## Story

As a developer,
I want to create a new PostgreSQL, MySQL, or SQLite connection definition from the workspace,
so that I can add the databases I need to work with.

## Acceptance Criteria

1. Given I open the connection form dialog from the workspace, when I choose to create a new connection, then I can select PostgreSQL, MySQL, or SQLite as the connection type, and the form shows the relevant fields for the selected engine.
2. Given I enter incomplete or invalid connection details, when I submit or test the form, then inline validation identifies the specific fields that need correction, and my entered values are preserved so I can fix them without restarting the flow.
3. Given I enter valid connection details for a supported engine, when I save the new connection definition, then the connection is added to the reusable connection list, and the workspace remains in the same overall context.

## Tasks / Subtasks

- [x] Implement connection create workflow UI inside the existing workspace route (AC: 1, 2, 3)
  - [x] Add a `ConnectionFormDialog` product component and keep it opened from the existing `Create Connection` action in `frontend/src/routes/index.tsx`.
  - [x] Add engine selector options for `postgres`, `mysql`, and `sqlite`, and render engine-specific fields.
  - [x] Keep the workflow in-place: no route change, no onboarding page, no full-screen takeover.
- [x] Implement client-side validation and recoverable form UX (AC: 1, 2)
  - [x] Add hybrid validation: inline required-field validation while editing, plus full validation on `Save` and `Test Connection` action clicks.
  - [x] Preserve all entered values and current engine selection when validation fails.
  - [x] Move focus to the first invalid field on submit failures; ensure labels and messages are screen-reader friendly.
- [x] Extend backend connection validation rules to match supported engines (AC: 1, 2, 3)
  - [x] Add explicit engine allow-list validation in `internal/connections` (`postgres`, `mysql`, `sqlite`) and reject unsupported drivers with normalized errors.
  - [x] Enforce required metadata per engine in service-layer validation while preserving existing secret-redaction guarantees.
  - [x] Keep persistence/domain/DTO boundaries intact and do not expose secret refs to frontend DTOs.
- [x] Wire save flow and list refresh through generated Wails bindings (AC: 3)
  - [x] Use generated bindings (`frontend/bindings/github.com/Mirai3103/aiodb-studio/connectionservice.js`) for `SaveConnection` and `ListConnections`.
  - [x] On successful save, refresh the in-workspace connection list and close/reset dialog state.
  - [x] On backend validation failures, map normalized errors to inline field/form feedback without losing input.
- [x] Add tests for connection creation behavior and validation boundaries (AC: 1, 2, 3)
  - [x] Add backend tests for engine-specific validation matrix and unsupported-driver rejections.
  - [x] Add frontend tests (or minimal component-level coverage if test harness is introduced in this story) for dialog state, validation preservation, and successful list update behavior.
  - [x] Re-run backend tests and frontend lint/build checks after binding-consuming UI changes.

## Dev Notes

### Story Intent

Story 1.3 is the first end-user-facing connection flow built on top of Story 1.2 secure persistence. The implementation should expose a practical create experience in the existing workspace shell, with deterministic validation and no context loss.

### Story Foundation (Epic Context)

- Epic 1 establishes local-first secure connection workflows before schema and query features.
- Story 1.3 directly implements FR1 and FR9 with support for PostgreSQL, MySQL, and SQLite create flows.
- This story must stay aligned with follow-up stories:
  - Story 1.4 (edit) should reuse the same form architecture.
  - Story 1.6 (test/open with clear feedback) will extend these create-time contracts.

### Previous Story Intelligence (1.2)

- Secure metadata and secret handling are already implemented in:
  - `internal/appstate`
  - `internal/secrets`
  - `internal/connections`
- Existing exported backend methods are already available through `ConnectionService`:
  - `SaveConnection`
  - `GetConnection`
  - `ListConnections`
- Reuse these flows instead of introducing parallel persistence paths.
- Keep `main.go` as composition-only and avoid moving feature logic there.

### Current Codebase Reality (Important)

- The architecture target expects feature folders such as `frontend/src/features/connections`, but the current repo still uses route-centric scaffolding for the workspace shell in `frontend/src/routes/index.tsx`.
- For this story, create a minimal product component structure without broad refactor:
  - introduce focused connection form/list modules
  - integrate into the existing route shell
  - avoid reorganizing unrelated UI code

### Architecture Compliance Requirements

- Wails services and events remain the application boundary; do not add REST/HTTP layers.
- Keep model separation explicit:
  - persistence models (`internal/appstate`, SQLite)
  - domain/service models (`internal/connections`)
  - bridge DTOs (`json` camelCase contracts)
- Continue date-time formatting as ISO 8601 UTC across bridge payloads.
- Use direct success payloads and idiomatic Go errors; avoid envelope wrappers.

### Backend Requirements and Guardrails

- Extend `internal/connections/service.go` validation so supported engine requirements are explicit and test-covered.
- Preserve existing secret handling guarantees:
  - no plaintext credential persistence in app-state DB
  - no secret exposure in DTOs/logs/errors
- Do not add test/open-connect behavior that belongs to Story 1.6; keep this story focused on create-definition flow and save.

### Frontend Requirements and Guardrails

- Keep users inside the same workspace context (UX-DR1, UX-DR4, UX-DR18).
- Provide create dialog behaviors:
  - engine selector (postgres/mysql/sqlite)
  - engine-relevant fields
  - inline errors and preserved values
  - keyboard submission and focus trapping
- Ensure the empty/shell state still emphasizes `Create Connection` as primary first-use action.

### File Structure Guidance

- Backend likely touch points:
  - `internal/connections/service.go`
  - `internal/connections/service_test.go`
  - optionally `internal/connections/validation.go` (new, if validation extracted)
- Frontend likely touch points:
  - `frontend/src/routes/index.tsx`
  - `frontend/src/components/workspace/ConnectionFormDialog.tsx` (new)
  - `frontend/src/components/workspace/ConnectionList.tsx` (new) or equivalent local route component split
  - optionally `frontend/src/lib/connections/*` for form schema/mappers
- Generated artifacts:
  - consume `frontend/bindings/**` only; do not hand-edit generated files

### Testing Requirements

- Backend:
  - supported engine allow-list validation tests
  - required-field matrix tests per engine
  - redaction/normalized error behavior remains intact
- Frontend:
  - dialog open/close behavior from workspace
  - inline validation + value preservation on invalid submit
  - successful save updates reusable connection list without route/context reset
- Validation commands:
  - `env GOCACHE=/tmp/go-build GOMODCACHE=/tmp/go-mod go test ./internal/...`
  - `env GOCACHE=/tmp/go-build GOMODCACHE=/tmp/go-mod go test ./...`
  - `bun run lint`
  - `bun run build`

### Git Intelligence Summary

- Recent commits indicate initial BMAD planning and foundation setup with Story 1.1 completed.
- Story 1.2 implementation already introduced secure app-state + keyring + connection service contracts; Story 1.3 should build directly on those artifacts rather than redefining contracts.

### Scope Boundaries

- In scope:
  - create-connection dialog and engine-aware form rendering
  - inline + submit validation with preserved user input
  - save through existing connection service and list update in workspace
  - backend validation hardening for supported engines
- Out of scope:
  - full edit flow (Story 1.4)
  - delete flow (Story 1.5)
  - connection test/open lifecycle and status UX (Story 1.6)
  - favorites/recents workflows (Story 1.7)
  - SQLite-specific local file enhancements beyond baseline create support (Story 1.8)

### Open Questions / Clarifications

- Generated bindings are currently JS files under `frontend/bindings/**`; if TS bindings are desired later, that should be handled as a separate tooling decision.
- `_bmad-output/project-context.md` still contains stale starter-era notes (for example module-path mismatch references). Use current repository state and Story 1.2 outputs as source of truth.

### References

- [Source: _bmad-output/planning-artifacts/epics.md - Epic 1 / Story 1.3]
- [Source: _bmad-output/planning-artifacts/prd.md - FR1, FR9, NFR9, NFR11, NFR19]
- [Source: _bmad-output/planning-artifacts/epics.md - UX Design Requirements (UX-DR1, UX-DR2, UX-DR4, UX-DR18, UX-DR24, UX-DR26)]
- [Source: _bmad-output/planning-artifacts/ux-design-specification.md - ConnectionFormDialog + Form Patterns]
- [Source: _bmad-output/planning-artifacts/architecture.md - Data Architecture, Security, Communication, Boundaries, Enforcement]
- [Source: _bmad-output/implementation-artifacts/1-2-persist-secure-connection-definitions.md]
- [Source: _bmad-output/implementation-artifacts/sprint-status.yaml]

## Dev Agent Record

### Agent Model Used

GPT-5 Codex

### Debug Log References

- 2026-03-22: Loaded bmad-create-story workflow and auto-selected first backlog story `1-3-create-new-database-connections` from sprint status.
- 2026-03-22: Analyzed epics/prd/architecture/ux specs and previous Story 1.2 implementation context to derive implementation guardrails.
- 2026-03-22: Generated story context with explicit file targets, validation matrix requirements, and scope boundaries.
- 2026-03-22: Started bmad-dev-story implementation and moved sprint status `1-3-create-new-database-connections` to `in-progress`.
- 2026-03-22: Added failing backend tests for supported driver allow-list and engine-specific required fields, then implemented service validation to satisfy tests.
- 2026-03-22: Implemented workspace `ConnectionFormDialog` and dynamic `ConnectionList` wired to generated Wails bindings (`SaveConnection`, `ListConnections`) without route/context changes.
- 2026-03-22: Added frontend unit tests with Bun for form validation and connection-list update logic (`connection-form-logic.test.ts`).
- 2026-03-22: Verified with `go test ./internal/...`, `go test ./...`, `bun test`, `bun run lint`, and `bun run build`.

### Completion Notes List

- Implemented a modal in-workspace create-connection flow with engine selection (`postgres`, `mysql`, `sqlite`) and engine-specific field rendering.
- Added hybrid validation and recovery UX: inline field errors, submit/test validation, focus-to-first-error, focus trapping, and value preservation.
- Kept workflow in-place on the existing workspace route; no navigation changes or onboarding detours.
- Wired save/list operations to generated Wails bindings and updated the visible reusable connection list immediately on save.
- Hardened backend validation in `internal/connections/service.go` with driver normalization/allow-list and per-engine required-field rules.
- Added backend validation tests and lightweight frontend logic tests; full requested command suite passes.

### File List

- `_bmad-output/implementation-artifacts/1-3-create-new-database-connections.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `internal/connections/service.go`
- `internal/connections/service_test.go`
- `frontend/src/routes/index.tsx`
- `frontend/src/components/workspace/ConnectionFormDialog.tsx`
- `frontend/src/components/workspace/ConnectionList.tsx`
- `frontend/src/components/workspace/connection-form-logic.ts`
- `frontend/src/components/workspace/connection-form-logic.test.ts`

### Change Log

- 2026-03-22: Implemented Story 1.3 create-connection workflow, added backend validation guardrails, wired frontend to Wails bindings, and added frontend/backend tests.
