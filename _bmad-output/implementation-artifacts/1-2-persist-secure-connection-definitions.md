# Story 1.2: Persist Secure Connection Definitions

Status: review

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

## Story

As a developer,
I want my saved connection metadata and secrets stored securely,
so that I can reuse database connections without exposing credentials in plaintext.

## Acceptance Criteria

1. Given a new or edited connection definition, when I choose to save it, then non-sensitive metadata is stored in the local app-state database, and sensitive credentials are stored through OS-backed secure storage rather than plaintext app state.
2. Given a saved connection, when the application reloads it, then the connection record references secrets indirectly, and logs, diagnostics, and stored metadata do not expose secret values.

## Tasks / Subtasks

- [x] Establish app-state persistence foundation for connection metadata (AC: 1, 2)
  - [x] Create `internal/appstate` package with SQLite initialization using `modernc.org/sqlite` and migration wiring.
  - [x] Add initial migration(s) for a `connections` table that stores only non-sensitive metadata and secret references (never raw credentials).
  - [x] Define persistence models in `snake_case`-mapped schema and explicit domain/DTO mapping boundaries.
- [x] Add OS-backed secret storage adapter (AC: 1, 2)
  - [x] Create `internal/secrets` package using `github.com/zalando/go-keyring`.
  - [x] Implement set/get/delete behavior keyed by stable secret reference IDs.
  - [x] Ensure secret retrieval failures are normalized and never leak plaintext in logs/errors.
- [x] Implement connection persistence service with metadata/secret separation (AC: 1, 2)
  - [x] Create `internal/connections` service/repository interfaces for save/load update flows.
  - [x] Persist non-secret fields in app-state SQLite and credentials in keyring, linked by opaque secret reference.
  - [x] Expose Wails-friendly DTOs that use `camelCase`, ISO 8601 UTC for timestamps, and no secret material.
- [x] Wire minimal exported backend methods required by upcoming connection UI flows (AC: 1, 2)
  - [x] Register a product-safe connection service in composition root without moving business logic into `main.go`.
  - [x] Regenerate Wails bindings after exported service changes.
- [x] Add guardrail tests and verification (AC: 1, 2)
  - [x] Add Go tests for migration/bootstrap, metadata persistence, secret reference linkage, and redaction behavior.
  - [x] Verify `go test ./...` passes and no tests/assertions include plaintext credentials.
  - [x] Run frontend/build sanity checks needed after bindings changes.

## Dev Notes

### Story Intent

This story introduces the first real persistence and security boundary in the product: local app-state SQLite for metadata plus OS keyring for credentials. Keep scope constrained to secure save/load primitives and contract shape required for upcoming connection CRUD stories; do not implement full connection form UX, schema loading, or query execution here.

### Story Foundation (Epic Context)

- Epic 1 establishes secure, reusable connection workflows before deeper schema/query features.
- Story 1.2 is the architectural hinge for FR5, FR10, FR11, FR12, FR13 and enables Stories 1.3-1.7.
- Required security behavior:
  - metadata and secrets are separated
  - secrets are OS-backed
  - persisted records reference secrets indirectly
  - diagnostics/logs avoid secret exposure

### Previous Story Intelligence (1.1)

- Story 1.1 already normalized starter residue, removed demo behavior, and set a product-safe composition root.
- The app now opens directly into workspace shell and bindings generation flow is already validated.
- Reuse this baseline:
  - Keep `main.go` as composition root only.
  - Keep generated artifacts regenerated, never hand-edited.
  - Continue using existing Taskfile/Wails commands for generation and validation.

### Architecture Compliance Requirements

- Keep Wails services/events as the app boundary; do not add local HTTP layers.
- Enforce model separation:
  - persistence models (SQLite)
  - domain models (business logic)
  - bridge DTOs (frontend contracts)
- DTO and bridge contract rules:
  - `camelCase` fields across the bridge
  - ISO 8601 UTC date/time strings
  - normalized errors (no driver/native leakage)
- Package boundaries for this story:
  - `internal/appstate` for SQLite db and migrations
  - `internal/secrets` for keyring integration only
  - `internal/connections` for connection save/load orchestration

### Security Guardrails

- Never store plaintext credentials in:
  - app-state SQLite
  - frontend state persistence
  - logs/errors/diagnostics
  - repository files or fixtures
- Secret references should be opaque IDs/tokens with no reversible meaning.
- Ensure redaction policy is consistent for both error paths and debug logging fields.

### File Structure Guidance

- Expected new/updated backend paths (minimum):
  - `internal/appstate/db.go`
  - `internal/appstate/migrations.go`
  - `internal/appstate/migrations/0001_initial.sql` (or equivalent initial migration)
  - `internal/secrets/keyring_store.go`
  - `internal/connections/service.go`
  - `internal/connections/repository.go`
  - `internal/connections/models.go`
  - `internal/connections/dto.go`
  - `internal/connections/service_test.go`
- Composition wiring touch points:
  - `main.go`
  - service registration files created during Story 1.1 (`app_config.go`, `workspace_service.go`) as needed
- Generated artifacts:
  - `frontend/bindings/**` (regenerate only)

### Testing Requirements

- Backend tests required in this story:
  - app-state DB initialization + migration application
  - save/load connection metadata without secret fields
  - keyring save/load/delete via adapter abstraction
  - secret reference linkage (metadata record -> keyring secret)
  - log/error redaction assertions for credential-bearing failures
- Validation commands:
  - `go test ./...`
  - bindings generation command via existing workflow
  - frontend lint/build sanity if generated bindings touched frontend imports

### Scope Boundaries

- In scope:
  - secure persistence primitives
  - metadata/secret separation contracts
  - app-state + keyring foundational implementation
  - backend DTO shape for upcoming connection flows
- Out of scope:
  - full create/edit connection dialog UX behavior (Story 1.3/1.4)
  - delete/recent/favorites workflows (later Epic 1 stories)
  - schema tree, query execution, result grid logic (Epics 2-3+)

### Open Questions / Clarifications

- `docs` and `_bmad-output/project-context.md` contain stale starter references (`module changeme`, demo service presence) that were already resolved in Story 1.1. Treat repository state and Story 1.1 output as source of truth for current module/binding paths.
- For testability, decide whether `internal/secrets` should define a storage interface (`Store`) and use go-keyring in production adapter only; this is recommended.

### References

- [Source: _bmad-output/planning-artifacts/epics.md - Epic 1 / Story 1.2]
- [Source: _bmad-output/planning-artifacts/prd.md - FR5, FR10-FR13, NFR6-NFR9]
- [Source: _bmad-output/planning-artifacts/architecture.md - Data Architecture, Authentication & Security, API & Communication Patterns]
- [Source: _bmad-output/planning-artifacts/architecture.md - Implementation Sequence, Pattern Rules, Project Boundaries]
- [Source: _bmad-output/implementation-artifacts/1-1-productize-the-desktop-shell.md - completion notes and validated workflows]
- [Source: _bmad-output/implementation-artifacts/sprint-status.yaml]

## Dev Agent Record

### Agent Model Used

GPT-5 Codex

### Debug Log References

- 2026-03-22: Loaded bmad create-story workflow, resolved next backlog story from sprint status (`1-2-persist-secure-connection-definitions`).
- 2026-03-22: Analyzed epics, architecture, PRD, UX, project-context, and previous story outputs to build implementation guardrails.
- 2026-03-22: Generated comprehensive story file and advanced sprint status to `ready-for-dev`.
- 2026-03-22: Added failing tests first for `internal/appstate`, `internal/secrets`, and `internal/connections` to enforce migration, secret-store, and redaction behavior.
- 2026-03-22: Implemented SQLite app-state migrations, keyring-backed secret adapter, connection repository/service layers, and connection service composition wiring.
- 2026-03-22: Regenerated Wails TypeScript bindings and validated with `go test ./internal/...`, `go test ./...`, `bun run lint`, and `bun run build`.

### Completion Notes List

- Implemented `internal/appstate` with embedded SQL migrations and a `connections` table that excludes plaintext credential columns.
- Implemented `internal/secrets` with `go-keyring` production adapter and in-memory adapter used by tests.
- Implemented `internal/connections` repository/service with metadata/secret separation, indirect secret references, and redacted storage error handling.
- Registered `ConnectionService` in app composition and exposed minimal save/get/list methods for upcoming connection UI stories.
- Regenerated Wails bindings to include the new connection service contracts.
- Added and passed guardrail tests for migration bootstrap, metadata/secret linkage, and secret redaction constraints.

### File List

- `_bmad-output/implementation-artifacts/1-2-persist-secure-connection-definitions.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `app_config.go`
- `connection_service.go`
- `connection_service_test.go`
- `go.mod`
- `go.sum`
- `main_test.go`
- `internal/appstate/db.go`
- `internal/appstate/db_test.go`
- `internal/appstate/migrations.go`
- `internal/appstate/models.go`
- `internal/appstate/migrations/0001_initial.sql`
- `internal/secrets/store.go`
- `internal/secrets/store_test.go`
- `internal/secrets/keyring_store.go`
- `internal/connections/models.go`
- `internal/connections/dto.go`
- `internal/connections/repository.go`
- `internal/connections/service.go`
- `internal/connections/service_test.go`
- `frontend/bindings/github.com/Mirai3103/aiodb-studio/connectionservice.ts`
- `frontend/bindings/github.com/Mirai3103/aiodb-studio/index.ts`
- `frontend/bindings/github.com/Mirai3103/aiodb-studio/internal/connections/index.ts`
- `frontend/bindings/github.com/Mirai3103/aiodb-studio/internal/connections/models.ts`
- `frontend/bindings/github.com/Mirai3103/aiodb-studio/models.ts`
- `frontend/bindings/github.com/Mirai3103/aiodb-studio/workspaceservice.ts`
- `frontend/bindings/github.com/wailsapp/wails/v3/internal/eventcreate.ts`
- `frontend/bindings/github.com/wailsapp/wails/v3/internal/eventdata.d.ts`
- `frontend/bindings/github.com/Mirai3103/aiodb-studio/greetservice.js` (deleted)
- `frontend/bindings/github.com/Mirai3103/aiodb-studio/index.js` (deleted)
- `frontend/bindings/github.com/wailsapp/wails/v3/internal/eventcreate.js` (deleted)

### Change Log

- 2026-03-22: Implemented secure connection persistence foundation (app-state SQLite + keyring), added service/repository/test coverage, wired connection service into app startup, and regenerated bindings.
