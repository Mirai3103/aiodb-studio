# Story 1.8: Support Local SQLite Database Connections

Status: done

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

## Story

As a developer,
I want to open local SQLite database files as first-class connections,
so that I can use aiodb-studio for lightweight local workflows as well as server databases.

## Acceptance Criteria

1. Given I want to configure a SQLite connection, when I create or edit that connection, then I can provide the local database file path through the desktop app flow, and the saved definition behaves like a supported reusable connection.
2. Given a valid saved SQLite connection, when I test or open it, then the workflow uses the same status, error, and recovery patterns as other supported engines, and SQLite remains usable without any cloud dependency.

## Tasks / Subtasks

- [x] Add a native SQLite file-selection bridge that fits the current Wails service boundary (AC: 1)
  - [x] Add a new exported `ConnectionService` method for choosing a SQLite database file from the desktop app flow instead of inventing a browser-only file input.
  - [x] Use the current Wails v3 application dialog API already available in the pinned Go dependency (`application.Get()`, `Dialog.OpenFileWithOptions`, `OpenFileDialogOptions`, optional file filters) and keep the dialog logic out of `main.go`.
  - [x] Return a bridge-safe result that includes the selected path or a clean cancelled/empty outcome without leaking platform-native details to the frontend.
- [x] Extend the existing connection form with SQLite-specific local-file UX instead of rebuilding the flow (AC: 1)
  - [x] Update `frontend/src/components/workspace/ConnectionFormDialog.tsx` to add a `Browse…` entry point when `driver === "sqlite"` while keeping the current editable path field.
  - [x] Keep the existing create/edit dialog, validation, focus management, and in-workspace behavior from Stories 1.3 and 1.4; do not add a separate SQLite-only route or modal stack.
  - [x] Make SQLite copy and field labeling clearly local-file oriented so users understand that `databaseName` is acting as the SQLite file path in this product contract.
- [x] Harden SQLite path handling and preserve existing connection semantics (AC: 1, 2)
  - [x] Reuse the existing `databaseName` field in DTOs and persistence as the SQLite path; do not introduce a parallel `filePath` persistence model in this story.
  - [x] Tighten validation/normalization only where needed for real local-file usage: trimmed paths, no empty values, no placeholder directory-only values, and deterministic behavior when editing an existing SQLite connection.
  - [x] Keep SQLite credential behavior unchanged: no password requirement, no secret persistence, and direct-open capability remains based on the existing SQLite rules.
- [x] Ensure test/open/reopen flows stay aligned with the current workspace behavior (AC: 2)
  - [x] Verify that the existing `TestConnection` and `OpenConnection` flows continue to work for saved and ad hoc SQLite inputs after the browse workflow lands.
  - [x] Preserve the current active-connection, favorites, and recents behavior introduced in Stories 1.6 and 1.7; SQLite should plug into those surfaces instead of getting special-case navigation.
  - [x] Keep failure states actionable in place with the same recovery posture already used for other engines.
- [x] Add regression coverage for SQLite local-file workflows (AC: 1, 2)
  - [x] Add backend tests for any new browse/path helper behavior plus SQLite validation/update cases that this story changes.
  - [x] Extend frontend DOM/unit tests to cover browse-driven path population, create/edit SQLite form behavior, and no-regression open/test flows.
  - [x] Run verification commands: `env GOCACHE=/tmp/go-build GOMODCACHE=/tmp/go-mod go test ./internal/...`, `env GOCACHE=/tmp/go-build GOMODCACHE=/tmp/go-mod go test ./...`, `bun test`, `bun run lint`, `bun run build`.

## Dev Notes

### Story Intent

Story 1.8 is not about adding baseline SQLite support from scratch. The repo already accepts `sqlite` as a driver, stores SQLite definitions, and can test/open them. The missing product step is treating local SQLite databases as first-class desktop files through a native local-file workflow that feels intentional inside the existing workspace.

### Story Foundation (Epic Context)

- Epic 1 is still focused on secure, reusable connection workflows before schema exploration and query features.
- Story 1.8 implements FR39 and depends on the connection create/edit/test/open/favorites/recents chain already established in Stories 1.3 through 1.7.
- Story 1.9 handles packaging baseline separately; do not fold cross-platform release work into this story beyond what is required to keep SQLite local-file workflows platform-appropriate.

### Previous Story Intelligence (1.7)

- Story 1.7 already made favorites and recents part of the normal connection launcher, and those surfaces must continue to work for SQLite without a separate branch.
- The current workspace keeps connection actions in `frontend/src/routes/index.tsx` and product UI in `frontend/src/components/workspace/*`; keep that same route-local, in-place interaction model.
- DOM-backed frontend tests already exist for the workspace and dialog behavior. Extend them rather than introducing a second UI test approach.
- The current connection ordering and reopen logic already assumes SQLite can open directly without a stored secret. Preserve that instead of adding new credential prompts.

### Current Codebase Reality (Important)

- SQLite is already an allowed driver in `internal/connections/service.go`, and runtime test/open support already exists in `internal/connections/tester.go`.
- The current create/edit form already exposes SQLite and treats `databaseName` as the SQLite path while hiding host/username requirements.
- `canOpenConnectionDirectly()` already returns `true` for SQLite connections, so the workspace currently treats SQLite as directly openable without secure-store secrets.
- The real gap is UX and desktop integration: the app still relies on a raw text path field and does not yet offer a native file-selection flow for SQLite.
- `connection_service.go` is already the Wails bridge surface for connection operations. If native file browsing requires Wails application access, keep the bridge thin there and keep connection/path rules in reusable helpers rather than moving product logic into `main.go`.

### Architecture Compliance Requirements

- Keep Wails exported service methods as the only application boundary. Do not add HTTP endpoints, browser-only local APIs, or ad hoc side channels for file selection.
- Keep DTOs explicit and bridge-safe. If a new browse result DTO is added, keep it small, JSON-serializable, and free of platform-native implementation details.
- Reuse the existing metadata/secret split:
  - SQLite path metadata belongs in app-state persistence with other connection metadata.
  - SQLite must not create fake secret references or special secure-store handling.
- The product remains offline/local-first. SQLite local-file workflows must not require cloud services or remote coordination.

### Latest Technical Note

- The pinned backend dependency already exposes the native dialog primitives needed for this story in `github.com/wailsapp/wails/v3/pkg/application` at `v3.0.0-alpha.74`, including `application.Get()`, `Dialog.OpenFileWithOptions`, `OpenFileDialogOptions`, and `OpenFileDialogStruct.AddFilter`. Use those current APIs if native file browsing is implemented; do not turn this story into a Wails upgrade sweep.

### Backend Requirements and Guardrails

- Prefer a thin bridge method on `ConnectionService` for the native file picker and keep connection/path validation in the existing connection domain code where practical.
- Reuse existing SQLite persistence contracts and DTO shape rather than introducing a new storage model just for local files.
- Keep SQLite validation pragmatic:
  - accept real local-file paths,
  - reject blank/obviously invalid placeholder values,
  - preserve deterministic edit/save behavior,
  - avoid leaking raw driver internals or platform-dialog errors.
- Preserve current runtime behavior:
  - `TestConnection` and `OpenConnection` already support SQLite,
  - saved SQLite connections should keep working,
  - ad hoc SQLite open/test should remain supported where the current contract already allows it.

### Frontend Requirements and Guardrails

- Keep the UX inside the existing `ConnectionFormDialog` and workspace route. No new onboarding flow, no route change, and no browser `<input type="file">` fallback as the primary desktop path.
- The SQLite experience should remain editable after browsing:
  - users can browse to choose a file,
  - users can still correct the path manually,
  - edit mode should preload and preserve the chosen path cleanly.
- Reuse current feedback patterns:
  - inline field errors,
  - in-place test/open status,
  - existing active-connection and recovery surfaces.
- Keep the interface calm and dense. This story should improve the SQLite path workflow, not add visual sprawl.

### File Structure Guidance

- Primary backend touch points:
  - `connection_service.go`
  - `connection_service_test.go`
  - `internal/connections/service.go`
  - `internal/connections/service_test.go`
  - optionally a focused helper file in `internal/connections` if SQLite path normalization/browse result mapping needs extraction
- Primary frontend touch points:
  - `frontend/src/components/workspace/ConnectionFormDialog.tsx`
  - `frontend/src/components/workspace/connection-form-logic.ts`
  - `frontend/src/components/workspace/ConnectionFormDialog.test.tsx`
  - `frontend/src/routes/-index.test.tsx`
  - `frontend/src/routes/index.tsx` only if route-level state needs a minimal browse callback or no-regression wiring
- Generated artifacts:
  - regenerate `frontend/bindings/**` after any exported Go service changes

### Testing Requirements

- Backend coverage should prove the story does not regress the existing SQLite semantics already present in the service layer.
- Add/extend tests for:
  - browse result to path field population if a bridge/helper is introduced,
  - SQLite validation with real local-file paths,
  - edit/save behavior preserving SQLite path metadata,
  - direct test/open behavior remaining intact after the new browse flow.
- Reuse the current Bun DOM-test setup and Go unit-test layout; do not introduce a new framework stack in this story.
- Regenerate bindings before trusting frontend imports after backend service changes.

### Git Intelligence Summary

- Recent commit history shows story-focused implementation (`story 1.7`, `story 1.3`, `story 1.1`) rather than broad refactors.
- The safest approach is incremental: extend the existing connection dialog and service surfaces instead of reshaping the module layout during Story 1.8.

### Scope Boundaries

- In scope:
  - native local-file selection for SQLite connections,
  - improved SQLite-specific create/edit UX inside the existing dialog,
  - path validation/normalization adjustments required for real local-file use,
  - regression-proof integration with current test/open/favorites/recents flows.
- Out of scope:
  - schema browsing or SQLite object introspection (Epic 2),
  - query execution or result rendering (Epic 3),
  - workspace restore/persistence beyond current connection metadata behavior (Epic 4),
  - broad packaging/signing/release work (Story 1.9),
  - SQLite database creation, migration tooling, import/export workflows, or multi-file project management.

### Open Questions / Clarifications

- If the native dialog returns a cancelled/empty selection, prefer a clean no-op result rather than treating cancellation as an error.
- Existing docs still contain some stale starter-era statements; trust the live repository state and completed story artifacts over older generated summaries when they conflict.

### References

- [Source: _bmad-output/planning-artifacts/epics.md - Story 1.8 acceptance criteria]
- [Source: _bmad-output/planning-artifacts/epics.md - FR39, NFR17]
- [Source: _bmad-output/planning-artifacts/prd.md - MVP scope, Journey 1, FR39, NFR17, local file access for SQLite selection]
- [Source: _bmad-output/planning-artifacts/architecture.md - Data Architecture, Authentication & Security, Wails service boundary, driver choices]
- [Source: _bmad-output/project-context.md - Critical Implementation Rules, Framework-Specific Rules, Missing Platform Capabilities]
- [Source: _bmad-output/implementation-artifacts/1-3-create-new-database-connections.md]
- [Source: _bmad-output/implementation-artifacts/1-4-edit-existing-database-connections.md]
- [Source: _bmad-output/implementation-artifacts/1-6-test-and-open-a-connection-with-clear-feedback.md]
- [Source: _bmad-output/implementation-artifacts/1-7-reopen-favorite-and-recent-connections.md]
- [Source: connection_service.go]
- [Source: internal/connections/service.go]
- [Source: internal/connections/tester.go]
- [Source: frontend/src/components/workspace/ConnectionFormDialog.tsx]
- [Source: frontend/src/components/workspace/connection-form-logic.ts]
- [Source: frontend/src/routes/index.tsx]
- [Source: frontend/src/components/workspace/ConnectionFormDialog.test.tsx]
- [Source: frontend/src/routes/-index.test.tsx]
- [Source: go doc github.com/wailsapp/wails/v3/pkg/application.App]
- [Source: go doc github.com/wailsapp/wails/v3/pkg/application.DialogManager.OpenFileWithOptions]
- [Source: go doc github.com/wailsapp/wails/v3/pkg/application.OpenFileDialogOptions]
- [Source: go doc github.com/wailsapp/wails/v3/pkg/application.OpenFileDialogStruct.AddFilter]

## Dev Agent Record

### Agent Model Used

GPT-5 Codex

### Debug Log References

- 2026-03-23: Loaded `bmad-create-story` workflow and auto-selected the first backlog story `1-8-support-local-sqlite-database-connections` from sprint status.
- 2026-03-23: Analyzed epics, PRD, architecture, UX specification, project context, and Story 1.3 through 1.7 artifacts for continuity requirements and scope boundaries.
- 2026-03-23: Inspected the live repository and confirmed SQLite is already supported in driver selection, validation, and runtime test/open flows; identified the remaining gap as native desktop local-file workflow and SQLite-specific UX polish.
- 2026-03-23: Verified current Wails v3 alpha dialog APIs locally with `go doc` so the story can guide implementation without guessing or forcing a dependency upgrade.
- 2026-03-23: Generated Story 1.8 context and prepared sprint tracking update to `ready-for-dev`.
- 2026-03-23: Moved sprint tracking for Story 1.8 to `in-progress`, added failing backend tests for the SQLite picker bridge, and added failing frontend coverage for browse-path handling.
- 2026-03-23: Implemented `ConnectionService.BrowseSQLiteFile`, native Wails dialog wiring, SQLite dialog-directory resolution, and regenerated Wails TypeScript bindings.
- 2026-03-23: Extended `ConnectionFormDialog` with SQLite-specific browse UX and extracted small browse-result normalization logic into `connection-form-logic.ts`.
- 2026-03-23: Verified no regression in saved/open/favorites/recents flows and passed `go test ./internal/...`, `go test ./...`, `bun test`, `bun run lint`, and `bun run build`.

### Completion Notes List

- Added a native `BrowseSQLiteFile` Wails service method that opens a desktop file picker, applies SQLite-focused filters, and returns a bridge-safe selected-path or cancelled result.
- Kept SQLite on the existing `databaseName` contract and added focused directory/path handling for the native picker without changing connection persistence semantics.
- Extended the existing connection dialog with a SQLite `Browse...` action, local-file-oriented copy, and browse-result handling while preserving the existing in-workspace create/edit/test/open flow.
- Added backend coverage for picker injection and dialog-directory resolution plus frontend unit/DOM coverage for browse-path normalization and no-regression workspace behavior.
- Regenerated Wails TypeScript bindings and passed the required Go and Bun validation commands.
- Addressed code review patches:
    - Secured all Service methods with mutex locks for thread safety.
    - Synchronized frontend/backend SQLite path validation (rejected directory placeholders).
    - Prevented dialog dismissal during asynchronous operations (browse, test, save).
    - Added comprehensive unit tests for SQLite validation and form state initialization.

### File List

- `_bmad-output/implementation-artifacts/1-8-support-local-sqlite-database-connections.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `connection_service.go`
- `connection_service_test.go`
- `frontend/bindings/github.com/Mirai3103/aiodb-studio/connectionservice.ts`
- `frontend/bindings/github.com/Mirai3103/aiodb-studio/index.ts`
- `frontend/bindings/github.com/Mirai3103/aiodb-studio/models.ts`
- `frontend/src/components/workspace/ConnectionFormDialog.tsx`
- `frontend/src/components/workspace/ConnectionFormDialog.test.tsx`
- `frontend/src/components/workspace/connection-form-logic.ts`
- `frontend/src/components/workspace/connection-form-logic.test.ts`
- `frontend/src/routes/-index.test.tsx`

### Change Log

- 2026-03-23: Implemented Story 1.8 SQLite desktop file-picker flow, regenerated Wails bindings, added backend/frontend regression coverage, and advanced the story to `review`.
- 2026-03-23: Addressed code review patches: Secured all Service methods with mutex locks, synchronized SQLite path validation, prevented dialog dismissal during async operations, and added unit tests.
- 2026-03-23: Story marked as `done`.
