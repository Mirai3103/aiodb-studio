# aiodb-studio - Development Guide

**Date:** 2026-03-21

## Prerequisites

- Go `1.25+`
- Bun
- Wails v3 CLI
- Platform dependencies required by Wails for your OS

## Local Setup

### 1. Install frontend dependencies

```bash
cd frontend
bun install
```

### 2. Run the app in development mode

From the repository root:

```bash
task dev
```

This uses the root `Taskfile.yml`, which delegates to Wails dev mode with `build/config.yml`.

## Primary Development Commands

### Root commands

- `task dev` — run Wails in development mode
- `task build` — build the application for the current platform
- `task package` — package the application for the current platform
- `task run` — run the built app

### Frontend commands

Run from `frontend/`:

- `bun run dev`
- `bun run build`
- `bun run build:dev`
- `bun run lint`

### Shared build-layer commands

Defined in `build/Taskfile.yml`:

- generate Wails bindings
- install frontend dependencies
- build frontend
- build server-mode binary
- create Docker build images
- generate icons
- update build assets

## Build Setup

## How the Build Works

1. frontend dependencies are installed via Bun
2. Wails bindings are generated from exported Go services
3. the frontend is built with Vite
4. Wails packages the embedded frontend into the native app

Important detail:

- bindings are generated into `frontend/bindings/`
- the frontend runtime plugin is configured in `frontend/vite.config.ts`
- the frontend is embedded into the Go binary via `//go:embed all:frontend/dist`

## Frontend Conventions

- TypeScript strict mode is enabled.
- Use `@/*` imports for app code.
- Do not edit `frontend/src/routeTree.gen.ts`.
- Do not edit `frontend/bindings/**`.
- Follow local file formatting rather than mass-reformatting the repo.

## Backend Conventions

- Wails services are registered in `main.go`.
- Only exported Go methods on registered services are frontend-callable.
- Backend logic should evolve into separate packages rather than continuing to grow in the root package.
- Bridge payloads should be explicit DTOs, not driver-native or internal implementation types.

## Current State Management Guidance

- Use TanStack Query for backend-backed async reads and cacheable operations.
- Use Zustand or a dedicated local-store layer for workspace state such as tabs, layout, selected connection, and drafts.
- Keep long-running operations in Go; use bridge events for progress and status.

## Testing Approach

There is no project-specific test setup yet.

Current state:

- no frontend test runner configured
- no Go test files in the application code

Recommended next steps:

- add Go tests before introducing real DB logic
- introduce frontend tests only after the first real product flows exist
- prioritize integration tests over shallow UI snapshot tests

## Common Development Tasks

### After changing Go services

- regenerate bindings before trusting frontend bridge imports

### After changing route files

- let TanStack Router regenerate `routeTree.gen.ts`

### Before building major DB features

- normalize the module path and stale binding alias configuration
- replace placeholder product metadata
- establish backend package boundaries

## Known Starter Residue

- `go.mod` still uses `module changeme`
- generated bindings currently land in `frontend/bindings/changeme`
- `frontend/vite.config.ts` and TS config aliases still reference a stale `@wails` path
- `build/config.yml`, `build/windows/info.json`, and package metadata still contain generic values

## Recommended First Engineering Milestones

1. Normalize module path and binding aliases.
2. Introduce backend package structure for connections and queries.
3. Add saved connection storage with secure secret handling.
4. Build first product routes and shell layout.
5. Build query editor and result grid.

---

_Generated using BMAD Method `document-project` workflow_
