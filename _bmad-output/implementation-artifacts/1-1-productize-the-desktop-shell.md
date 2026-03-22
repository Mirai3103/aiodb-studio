# Story 1.1: Productize the Desktop Shell

Status: done

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

## Story

As a developer,
I want the starter app normalized into a real aiodb-studio shell,
so that I can launch a branded, stable desktop app foundation on supported platforms.

## Acceptance Criteria

1. Given the current starter-based repository, when the application is updated for product use, then the Go module path, Wails bindings, demo services/events, stale alias assumptions, and placeholder app metadata are replaced with product-specific values, and the app launches into the aiodb-studio workspace shell instead of demo behavior.
2. Given a supported desktop platform, when I run the app locally, then it starts without requiring any cloud service dependency, and the shell is ready for in-workspace connection setup.

## Tasks / Subtasks

- [x] Normalize starter module and binding paths (AC: 1)
  - [x] Replace `module changeme` in `go.mod` with the final canonical module path for this repo.
  - [x] Regenerate Wails bindings using the existing task flow; do not hand-edit `frontend/bindings/**`.
  - [x] Remove or correct stale `@wails` alias assumptions in `frontend/vite.config.ts`, `frontend/tsconfig.json`, and `frontend/tsconfig.app.json` so they point only at real generated output.
- [x] Remove demo runtime behavior and leave a product-safe application composition root (AC: 1, 2)
  - [x] Remove `GreetService`, demo `time` event registration/emission, demo description text, and `Window 1` starter naming from `main.go` and related files.
  - [x] Keep `main.go` as the composition root only; do not start implementing connection, query, schema, secret, or app-state domain logic in this story.
  - [x] If a minimal exported service is needed to keep bindings generation valid, keep it product-safe and intentionally shaped for the future workspace shell.
- [x] Productize desktop metadata and packaging defaults (AC: 1, 2)
  - [x] Update `build/config.yml` info values to real aiodb-studio product metadata.
  - [x] Run `wails3 task common:update:build-assets` after metadata changes so generated platform assets stay in sync.
  - [x] Verify placeholder `My Company` / `My Product` values are removed from generated platform metadata artifacts used by Windows, Linux, macOS, and iOS packaging scaffolds.
- [x] Replace demo frontend entrypoints with a workspace shell baseline (AC: 1, 2)
  - [x] Create a primary workspace route at `/` instead of relying on the current demo-only routing setup.
  - [x] Remove or repurpose the current demo route/content (`about.tsx`, demo copy) so the app opens directly into a workspace shell.
  - [x] Use the existing provider stack in `frontend/src/routes/__root.tsx` and existing UI primitives to establish an IDE-style shell with a persistent sidebar region and main workspace region ready for connection setup.
- [x] Verify the normalized shell end to end (AC: 1, 2)
  - [x] Run bindings generation after backend export changes.
  - [x] Run `go test ./...` and fix compile/test regressions introduced by normalization work.
  - [x] Run frontend validation such as `bun run lint` and `bun run build`.
  - [x] Smoke-test local startup via `task dev` or the equivalent Wails dev flow and confirm the shell launches without any cloud dependency.
  - [x] Update docs or project context only if the normalized module/binding paths materially change the development rules.

## Dev Notes

### Story Intent

This is a foundation-normalization story, not a feature-delivery story. The goal is to remove starter residue that would otherwise poison every later story: placeholder module naming, bad binding paths, demo backend behavior, demo routing, and placeholder packaging metadata. Leave the app as a real product shell that is ready for Story 1.2 and later work, but do not pull connection persistence, secure storage, schema loading, or query execution into this story. [Source: _bmad-output/planning-artifacts/architecture.md - Brownfield Normalization Requirements] [Source: _bmad-output/planning-artifacts/epics.md - Additional Requirements]

### Current Repo Findings

- `go.mod` is normalized to `module github.com/Mirai3103/aiodb-studio`.
- Generated bindings now live under `frontend/bindings/github.com/Mirai3103/aiodb-studio/`.
- `frontend/vite.config.ts`, `frontend/tsconfig.json`, and `frontend/tsconfig.app.json` no longer contain stale `@wails/*` alias assumptions to non-existent paths.
- `main.go` no longer emits demo `time` events and no longer wires `GreetService`; application composition now routes through product-safe app configuration helpers.
- `greetservice.go` has been removed as part of demo runtime cleanup.
- Primary route entry now opens directly at `/` with a workspace shell route (`frontend/src/routes/index.tsx`) instead of relying on `about.tsx`.
- Product metadata in `build/config.yml` and generated platform metadata artifacts has been refreshed to `aiodb-studio` / `aiodb` values.

### Technical Requirements

- Keep the existing stack and normalize it in place: Go `1.25`, Wails `v3.0.0-alpha.74`, `@wailsio/runtime` `3.0.0-alpha.79`, React `19.2.4`, TypeScript `5.9`, Vite `8 beta`, Tailwind `4`. Do not turn this story into a dependency-upgrade sweep. [Source: _bmad-output/project-context.md - Technology Stack & Versions]
- Wails services and events remain the application boundary. Do not add HTTP endpoints, local REST shims, or raw driver/native structs crossing to the frontend. [Source: _bmad-output/project-context.md - Architecture Snapshot] [Source: _bmad-output/planning-artifacts/architecture.md - API / Bridge Naming Conventions]
- Generated files must not be edited manually: `frontend/bindings/**`, `frontend/src/routeTree.gen.ts`, and `frontend/dist/**`. Regenerate them through the existing workflow. [Source: _bmad-output/project-context.md - Critical Implementation Rules]
- Use `build/config.yml` as the metadata source of truth, then regenerate build assets rather than manually drifting platform metadata files. [Source: build/config.yml]

### Architecture Compliance

- `main.go` stays the composition root only. If the story needs a product-safe backend placeholder, keep it small and explicit; do not collapse future business logic into `main.go`. [Source: _bmad-output/project-context.md - Framework-Specific Rules]
- Starter normalization must happen before deeper implementation because bindings, module path, and config assumptions affect both frontend and backend work. [Source: _bmad-output/planning-artifacts/architecture.md - Cross-Component Dependencies]
- Future backend package boundaries are planned for `connections`, `queries`, `schema`, `workspace`, `secrets`, `appstate`, `drivers`, and `logging`, but this story should not create empty architecture theater unless required by the shell normalization work. [Source: _bmad-output/planning-artifacts/epics.md - Additional Requirements]
- If any bridge DTOs or exported service methods are introduced, keep DTO fields `camelCase` and date/time fields ISO 8601 UTC strings. [Source: _bmad-output/planning-artifacts/architecture.md - API / Bridge Naming Conventions]

### Library / Framework Requirements

- Use the root `Taskfile.yml` / `build/Taskfile.yml` flow for dev, build, and binding generation. [Source: docs/project-overview.md] [Source: build/Taskfile.yml]
- Regenerate bindings after backend export changes via the existing Wails task flow; do not create parallel scripts. [Source: _bmad-output/project-context.md - Development Workflow Rules] [Source: build/Taskfile.yml]
- Keep React strict-clean and continue using `@/*` imports for app code. [Source: _bmad-output/project-context.md - Language-Specific Rules]
- Reuse existing UI primitives in `frontend/src/components/ui` and the existing provider shell before adding new base UI systems. [Source: _bmad-output/project-context.md - Framework-Specific Rules] [Source: docs/component-inventory.md]

### File Structure Requirements

- Expected primary touch points:
  - `go.mod`
  - `main.go`
  - `greetservice.go` or its replacement/removal
  - `frontend/vite.config.ts`
  - `frontend/tsconfig.json`
  - `frontend/tsconfig.app.json`
  - `frontend/src/routes/__root.tsx`
  - `frontend/src/routes/about.tsx`
  - new workspace route file(s) under `frontend/src/routes/`
  - `build/config.yml`
  - generated platform metadata refreshed from `build/config.yml`
- Do not manually edit:
  - `frontend/bindings/**`
  - `frontend/src/routeTree.gen.ts`
- The shell should open directly into one primary workspace route, with only minimal auxiliary routes if needed. [Source: _bmad-output/planning-artifacts/epics.md - Additional Requirements]

### UX and Product Constraints

- The application must open directly into a persistent IDE-style workspace, not a separate onboarding wizard. [Source: _bmad-output/planning-artifacts/epics.md - UX-DR1]
- First-use guidance must live inside the workspace and make `Create Connection` the obvious next action when nothing is configured yet. [Source: _bmad-output/planning-artifacts/epics.md - UX-DR2]
- The shell baseline should already reflect the intended layout shape: persistent left sidebar plus main workspace region for query tabs, editor, results, and status feedback. This story only needs the shell baseline, not the full functional implementation of those areas. [Source: _bmad-output/planning-artifacts/epics.md - UX-DR3] [Source: _bmad-output/planning-artifacts/ux-design-specification.md - Implementation Approach]
- Keep the app lightweight and explicitly offline/local-first. No cloud account, online bootstrap, or remote dependency should be introduced. [Source: _bmad-output/planning-artifacts/prd.md - Implementation Considerations]

### Testing Requirements

- There is no mature test harness yet; that is not permission to skip verification. At minimum, prove the normalization work compiles and launches. [Source: _bmad-output/project-context.md - Testing Rules]
- Run `go test ./...` for backend/build safety.
- Run frontend validation through `bun run lint` and `bun run build`.
- Regenerate bindings before trusting frontend imports after backend service changes.
- Smoke-test `task dev` and verify the app opens into the workspace shell without demo event behavior and without any cloud dependency.

### Git Intelligence

- Recent git history contains only setup/planning commits (`init architecture`, `init prd`, `add bmad`, `initial`).
- There is no prior implementation story file or code pattern for this epic yet, so treat the current repository scan and planning artifacts as the authoritative context.

### Scope Boundaries

- In scope:
  - starter normalization
  - product metadata cleanup
  - binding-path cleanup
  - demo runtime removal
  - first real workspace shell entrypoint
- Out of scope:
  - connection CRUD
  - secure secret storage
  - app-state SQLite
  - schema exploration
  - query execution
  - large result handling
  - restore-state behavior beyond shell placeholders

### Open Questions / Clarifications

- Resolved in this implementation: canonical module path is set to `github.com/Mirai3103/aiodb-studio`, and bindings were regenerated against that module path.

### References

- `_bmad-output/planning-artifacts/epics.md`
- `_bmad-output/planning-artifacts/architecture.md`
- `_bmad-output/planning-artifacts/prd.md`
- `_bmad-output/planning-artifacts/ux-design-specification.md`
- `_bmad-output/project-context.md`
- `docs/project-overview.md`
- `docs/development-guide.md`
- `docs/deployment-guide.md`
- `docs/component-inventory.md`
- `go.mod`
- `main.go`
- `greetservice.go`
- `frontend/vite.config.ts`
- `frontend/tsconfig.json`
- `frontend/tsconfig.app.json`
- `frontend/src/routes/__root.tsx`
- `frontend/src/routes/about.tsx`
- `build/config.yml`
- `build/windows/info.json`

## Dev Agent Record

### Agent Model Used

GPT-5 Codex

### Implementation Plan

- Split the starter-heavy backend into a testable app configuration layer and a minimal workspace shell service.
- Replace the demo route with a first real `/` workspace layout using the existing provider stack and UI primitives.
- Regenerate bindings and build assets from the normalized app metadata, then validate with Go tests, frontend lint/build, and a Wails dev-mode smoke test.

### Debug Log References

- Story generated from planning artifacts, project context, and live repository scan on 2026-03-21 22:06:50 +0700.
- 2026-03-21 22:18 +0700: Added failing Go tests for productized app options, main window configuration, and shell service shape.
- 2026-03-21 22:19 +0700: Replaced demo runtime/event wiring with `app_config.go`, `workspace_service.go`, and a composition-root-only `main.go`.
- 2026-03-21 22:22 +0700: Replaced the demo frontend route with a product workspace shell and refreshed build metadata plus generated platform assets.
- 2026-03-21 22:27 +0700: Verified Wails dev mode reached the running app and connected to the frontend dev server before graceful interrupt.

### Completion Notes List

- Verified that `go.mod` and frontend alias settings were already normalized to `github.com/Mirai3103/aiodb-studio`; no further module-path edit was required in implementation.
- Added `WorkspaceService` plus `WorkspaceShellInfo` to keep bindings generation product-safe while keeping domain work out of Story 1.1.
- Removed demo `time` event behavior, deleted `greetservice.go`, and reduced `main.go` to the application composition root.
- Replaced the `about.tsx` starter route with a `/` workspace shell that opens directly into a persistent sidebar + main region layout.
- Updated `build/config.yml`, regenerated build assets, and patched remaining Windows MSIX metadata placeholders to match the productized metadata.
- Validation passed with `go test ./...`, `bun run lint`, `bun run build`, `wails3 generate bindings -ts`, `wails3 task common:update:build-assets`, and a successful `wails3 dev -config ./build/config.yml -port 9245` startup check.

### File List

- `_bmad-output/implementation-artifacts/1-1-productize-the-desktop-shell.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `app_config.go`
- `workspace_service.go`
- `main.go`
- `main_test.go`
- `greetservice.go` (deleted)
- `frontend/src/routes/__root.tsx`
- `frontend/src/routes/index.tsx`
- `frontend/src/routes/about.tsx` (deleted)
- `frontend/src/index.css`
- `frontend/bindings/github.com/Mirai3103/aiodb-studio/greetservice.js` (deleted)
- `frontend/bindings/github.com/Mirai3103/aiodb-studio/index.js`
- `frontend/bindings/github.com/Mirai3103/aiodb-studio/models.js`
- `frontend/bindings/github.com/Mirai3103/aiodb-studio/workspaceservice.js`
- `frontend/bindings/github.com/wailsapp/wails/v3/internal/eventcreate.js`
- `frontend/bindings/github.com/wailsapp/wails/v3/internal/eventdata.d.ts`
- `build/config.yml`
- `build/darwin/Info.dev.plist`
- `build/darwin/Info.plist`
- `build/ios/Info.dev.plist`
- `build/ios/Info.plist`
- `build/ios/LaunchScreen.storyboard`
- `build/ios/build.sh`
- `build/ios/entitlements.plist`
- `build/ios/project.pbxproj`
- `build/linux/desktop`
- `build/linux/nfpm/nfpm.yaml`
- `build/windows/info.json`
- `build/windows/msix/app_manifest.xml`
- `build/windows/msix/template.xml`
- `build/windows/nsis/wails_tools.nsh`
- `build/windows/wails.exe.manifest`

## Change Log

- 2026-03-21: Productized the desktop shell, regenerated bindings/build assets, and validated local startup through the Wails dev flow.
