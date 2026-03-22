# Story 1.7: Reopen Favorite and Recent Connections

Status: ready-for-dev

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

## Story

As a developer,
I want to mark important connections as favorites and reopen recent ones quickly,
so that recurring local and dev workflows take fewer steps.

## Acceptance Criteria

1. Given saved connection definitions, when I mark or unmark a connection as a favorite, then that preference is persisted locally and favorite connections are visibly distinguished in the workspace navigation.
2. Given I open connections over time, when I return to the app or the connection list, then I can see recent connections in recency order and I can reopen a favorite or recent connection directly from the workspace.

## Tasks / Subtasks

- [ ] Add backend contracts for favorite and recent connection workflows (AC: 1, 2)
  - [ ] Extend `internal/connections/dto.go` with bridge-safe request/response DTOs for favorite toggling and any recent/favorite list shape the frontend needs.
  - [ ] Add service methods in `internal/connections/service.go` for marking/unmarking favorites and returning connections in a deterministic order suitable for favorites/recents UI.
  - [ ] Expose the new exported Wails methods on `ConnectionService` in `connection_service.go` and regenerate `frontend/bindings/**` after the backend contract changes.
- [ ] Reuse existing persisted metadata instead of inventing parallel storage (AC: 1, 2)
  - [ ] Use the existing `favorite` and `last_used_at` fields in the app-state `connections` table and repository layer; do not create duplicate favorites/recents stores.
  - [ ] Ensure recents are based on `last_used_at` descending order and remain stable when some saved connections have never been opened.
  - [ ] Keep unsaved runtime connections from Story 1.6 out of recents unless they become saved metadata records.
- [ ] Add workspace UI for favorites and recents without breaking the current connection flow (AC: 1, 2)
  - [ ] Update `frontend/src/components/workspace/ConnectionList.tsx` to visibly distinguish favorites and provide a direct favorite toggle action.
  - [ ] Update `frontend/src/routes/index.tsx` to surface recent connections in the workspace and allow direct reopen from favorite/recent entries.
  - [ ] Preserve the existing open flow from Story 1.6, including the dialog path for saved connections without stored secrets.
- [ ] Keep the workflow recoverable and locally scoped (AC: 1, 2)
  - [ ] Fail favorite-toggle and recent-refresh actions with actionable messaging without disrupting unrelated workspace state.
  - [ ] Keep persistence local-only and avoid exposing secret material or secret-store internals through favorites/recents surfaces.
  - [ ] Avoid broad `internal/workspace` expansion unless a very small, clearly justified helper is required; keep the story aligned with current package reality.
- [ ] Add regression coverage for favorite and recent behaviors (AC: 1, 2)
  - [ ] Backend tests in `internal/connections/service_test.go` for favorite persistence, recent ordering, missing-connection handling, and `OpenConnection` updating saved-connection recency.
  - [ ] Frontend tests near the workspace components/routes for favorite badge/toggle state and direct reopen from recent/favorite surfaces.
  - [ ] Run verification commands: `env GOCACHE=/tmp/go-build GOMODCACHE=/tmp/go-mod go test ./internal/...`, `env GOCACHE=/tmp/go-build GOMODCACHE=/tmp/go-mod go test ./...`, `bun test`, `bun run lint`, `bun run build`.

## Dev Notes

### Story Intent

Story 1.7 turns the saved-connection list from a pure CRUD surface into a repeat-use launcher. The implementation should reduce reopen friction using persistent favorites and recents while keeping the workspace-local connection flow introduced in Story 1.6.

### Story Foundation (Epic Context)

- Epic 1 is about reliable, reusable connection workflows before schema browsing and querying.
- Story 1.7 implements FR6 and FR7 and depends directly on the saved-connection lifecycle from Stories 1.3 through 1.6.
- Story 1.7 should strengthen the path described in the PRD user journeys where users return to known databases through recents and favorites before deeper exploration work begins.

### Previous Story Intelligence (1.6)

- Story 1.6 established the real `TestConnection` and `OpenConnection` runtime flow and already updates `last_used_at` for saved connections on successful open.
- The workspace currently keeps active-connection and open-error state in `frontend/src/routes/index.tsx`; follow that same in-place, no-route-change interaction model.
- Story 1.6 added DOM-backed frontend tests and a small `jsdom` harness, so this story should extend those tests rather than falling back to helper-only coverage.
- Saved connections without a stored secret may still need the dialog-based connect path; favorites/recents must reuse that existing open behavior rather than bypassing it.

### Current Codebase Reality (Important)

- The app-state schema already persists `favorite` and `last_used_at` on the `connections` table in `internal/appstate/migrations/0001_initial.sql`.
- `internal/connections/repository.go` already loads and saves those fields, and `ConnectionDTO` already exposes `favorite` and `lastUsedAt`.
- `internal/connections/service.go` already sets `LastUsedAt` during successful `OpenConnection` for saved connections.
- There is still no `internal/workspace` package in the repository even though the target architecture reserves that area for broader persistence concerns.
- The frontend currently renders a flat saved-connection grid in `ConnectionList.tsx` with active/open/edit/delete actions, but there is no favorite toggle, no favorites section, and no recent-connections surface yet.

### Architecture Compliance Requirements

- Keep Wails exported service methods as the only frontend/backend boundary; do not add HTTP endpoints.
- Preserve explicit DTO contracts with `camelCase` fields for anything crossing the Wails bridge.
- Keep secret handling unchanged: favorites/recents are metadata-only and must not expose passwords, secret references, or keyring-specific failures.
- Respect the long-term architecture direction that favorites/recents belong to local app-state persistence, but avoid broad architectural expansion that is not justified by this story's scope.
- Keep users in the same workspace context for favorite toggling, recent reopening, and error recovery.

### Backend Requirements and Guardrails

- Prefer extending `internal/connections` for this story because the persisted favorite and recency fields already live on saved connection metadata there today.
- Do not introduce a second persistence path for recents/favorites outside the existing app-state `connections` table.
- Recent ordering should be explicit and deterministic:
  - saved connections with a newer `last_used_at` should appear first,
  - connections without `last_used_at` should not outrank recently opened ones,
  - favorite state must not be lost when other metadata changes.
- Favorite toggling should work by connection ID against saved definitions only and should return normalized errors for missing records or invalid requests.
- Ensure Story 1.6 behavior remains intact:
  - successful opens of saved connections continue updating recency,
  - unsaved runtime opens do not create phantom recent entries,
  - direct reopen can still route through the connect dialog when a runtime password is needed.

### Frontend Requirements and Guardrails

- Make favorite state visible in the workspace navigation without turning the connection screen into a noisy management dashboard.
- Add a low-friction toggle for marking/unmarking favorites and ensure the UI updates deterministically after success.
- Surface recent connections in recency order inside the workspace and allow reopening from that surface directly.
- Reuse the existing open flow and recovery UI from Story 1.6 instead of building a parallel path for favorites/recents.
- Keep the interface stable during toggle/open failures: no full-screen interruptions, no route changes, and no state resets that discard the active workspace.

### File Structure Guidance

- Primary backend touch points:
  - `connection_service.go`
  - `internal/connections/dto.go`
  - `internal/connections/repository.go`
  - `internal/connections/service.go`
  - `internal/connections/service_test.go`
- Primary frontend touch points:
  - `frontend/src/components/workspace/ConnectionList.tsx`
  - `frontend/src/components/workspace/ConnectionFormDialog.tsx` if open-path reuse needs minor adjustments
  - `frontend/src/components/workspace/connection-form-logic.ts`
  - `frontend/src/routes/index.tsx`
  - existing DOM-backed tests under `frontend/src/components/workspace` and `frontend/src/routes`
- Generated artifacts:
  - `frontend/bindings/**` after Wails binding regeneration

### Testing Requirements

- Reuse the current Go test suite under `internal/connections` for persistence and service behavior.
- Reuse the existing frontend DOM test setup rather than introducing a second UI test stack.
- Cover at least:
  - favorite toggle persists across reload/list fetch,
  - recent connections are returned/rendered in recency order,
  - opening a recent or favorite uses the same open/connect behavior as the main list,
  - deleting or editing a favorite/recent connection does not leave stale UI state behind.

### Scope Boundaries

- In scope:
  - persistent favorite toggle for saved connections,
  - visible favorite distinction in the workspace,
  - recent connections ordered by actual last-open time,
  - direct reopen from favorite/recent surfaces using the current workspace flow,
  - regression coverage for favorite/recent persistence and UI behavior.
- Out of scope:
  - schema browsing and metadata rendering (Epic 2),
  - workspace restore and saved-tab restoration (Epic 4),
  - SQLite-specific file-picker UX polish beyond whatever existing connection data already supports (Story 1.8),
  - query execution, tabs, and result rendering (Epic 3).

### References

- [Source: _bmad-output/planning-artifacts/epics.md - Story 1.7 acceptance criteria]
- [Source: _bmad-output/planning-artifacts/epics.md - FR6, FR7]
- [Source: _bmad-output/planning-artifacts/prd.md - Functional Requirements FR6, FR7, FR31, FR32]
- [Source: _bmad-output/planning-artifacts/prd.md - Journey 1 and Journey 2 repeat-use workflows]
- [Source: _bmad-output/planning-artifacts/architecture.md - App-State Persistence]
- [Source: _bmad-output/planning-artifacts/architecture.md - Backend Domain Boundaries]
- [Source: _bmad-output/planning-artifacts/architecture.md - Requirements Coverage Validation]
- [Source: _bmad-output/planning-artifacts/ux-design-specification.md - Executive Summary / Design Opportunities]
- [Source: _bmad-output/implementation-artifacts/1-6-test-and-open-a-connection-with-clear-feedback.md]
- [Source: internal/appstate/migrations/0001_initial.sql]
- [Source: internal/connections/dto.go]
- [Source: internal/connections/repository.go]
- [Source: internal/connections/service.go]
- [Source: frontend/src/components/workspace/ConnectionList.tsx]
- [Source: frontend/src/routes/index.tsx]
- [Source: _bmad-output/implementation-artifacts/sprint-status.yaml]

## Dev Agent Record

### Agent Model Used

GPT-5 Codex

### Debug Log References

- 2026-03-22: Loaded `bmad-create-story` workflow and auto-selected the first backlog story `1-7-reopen-favorite-and-recent-connections` from sprint status.
- 2026-03-22: Analyzed epics, PRD, architecture, UX specification, project context, and Story 1.6 implementation artifact for continuity and guardrails.
- 2026-03-22: Inspected current repository code paths and confirmed favorite and recency fields already exist in app-state persistence but are not yet surfaced through backend/frontend workflows.
- 2026-03-22: Generated Story 1.7 context and prepared sprint tracking update to `ready-for-dev`.

### Completion Notes List

- Story 1.7 created with implementation guidance for favorites and recents using the existing connection metadata model.
- Sprint tracking updated so Story 1.7 is the next `ready-for-dev` item in Epic 1.

### File List

- `_bmad-output/implementation-artifacts/1-7-reopen-favorite-and-recent-connections.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`

### Change Log

- 2026-03-22: Created Story 1.7 context and advanced sprint tracking to `ready-for-dev`.
