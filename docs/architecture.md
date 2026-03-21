# aiodb-studio - Architecture

**Date:** 2026-03-21
**Project Type:** desktop
**Architecture Pattern:** Wails-native desktop shell with React UI and generated bridge bindings

## Executive Summary

The current application is a monolithic desktop app with a clean runtime boundary but almost no product-specific backend architecture. Wails owns application startup, window creation, and the Go-to-frontend bridge. React owns the desktop UI shell. The codebase is therefore structurally suitable for a database client, but only as a shell: almost every domain capability still needs to be designed and implemented.

## Current Runtime Topology

```text
User
  -> Native Wails window
    -> React frontend (routes, providers, UI primitives)
      -> Generated Wails bindings
        -> Go services registered in main.go
          -> Native/backend domain logic
```

## Current Architecture Layers

### 1. Native Application Layer

Defined primarily in [main.go](/home/laffy/Desktop/aiodb-studio/main.go).

Responsibilities:

- creates the Wails application
- embeds frontend assets
- creates the main desktop window
- registers one demo event
- registers one demo service
- runs the application event loop

Current limitations:

- no package decomposition
- no lifecycle-managed app services beyond the demo service
- no domain separation for connections, query execution, or persistence

### 2. Backend Service Layer

Defined only by [greetservice.go](/home/laffy/Desktop/aiodb-studio/greetservice.go).

Responsibilities today:

- exposes one trivial Wails method: `Greet`

Missing responsibilities:

- connection management
- credential handling
- database driver abstraction
- query execution and cancellation
- schema inspection
- local settings persistence

### 3. Frontend Shell Layer

Defined in [frontend/src/main.tsx](/home/laffy/Desktop/aiodb-studio/frontend/src/main.tsx) and [frontend/src/routes/__root.tsx](/home/laffy/Desktop/aiodb-studio/frontend/src/routes/__root.tsx).

Responsibilities:

- bootstraps React
- creates the TanStack Router instance
- creates the shared `QueryClient`
- wraps the app in theme, tooltip, devtools, and toaster providers

Current state:

- infrastructure exists
- almost no product UI exists
- route surface is currently only a demo `about` route

### 4. Reusable UI Layer

Defined under `frontend/src/components/ui`.

Responsibilities:

- forms and field composition
- button, input, select, textarea primitives
- basic table markup
- toasts and tooltips

Current state:

- a solid starter design-system foundation
- enough to build connection dialogs and simple panels
- not yet enough for a production-grade result grid on its own

## Frontend / Backend Boundary

This project does **not** use HTTP as its internal application boundary.

Current boundary:

- frontend calls Go through generated Wails bindings
- backend can push events to frontend via Wails events
- all bridge contracts are process-local and typed loosely through Go method signatures and generated JS wrappers

Implications:

- frontend state should model desktop workflows, not REST resources
- backend services should return stable DTOs instead of leaking driver-native details
- long-running operations should emit progress and status events rather than blocking UI calls

## State Management

### Current State Model

- **TanStack Query:** configured, but not yet used for real backend data fetching.
- **Zustand:** installed, but not yet used.
- **Theme state:** handled through `next-themes`.
- **Route state:** handled by TanStack Router.
- **Transient UI feedback:** handled by Sonner toasts.

### Current Assessment

The state stack is promising but mostly unused. There are no stores, reducers, or domain caches yet. The empty `frontend/src/stores` and `frontend/src/types` folders suggest intended future structure.

### Recommended State Split for the DB Client

- **TanStack Query:** connection metadata fetches, schema trees, query history loads, test-connection calls.
- **Zustand or local store layer:** open tabs, selected connection, SQL editor session state, panel layout, grid preferences, unsaved draft state.
- **Route state:** navigable high-level views only.
- **Backend-owned state:** live connections, cancellations, credentials, driver handles, streaming cursors.

## Build and Packaging Architecture

### Current Build Flow

- Root `Taskfile.yml` provides user-facing commands.
- `build/Taskfile.yml` performs frontend install, binding generation, frontend build, Wails build, and packaging helpers.
- `build/config.yml` defines app metadata and Wails dev-mode orchestration.
- Platform-specific tasks live under `build/windows`, `build/linux`, `build/darwin`, `build/android`, and `build/ios`.

### Important Constraints

- build metadata is still placeholder quality
- generated bindings depend on exported Go services
- Wails Go/runtime versions are on alpha releases and should be upgraded carefully
- frontend dependency management is Bun-based in practice, despite generic starter READMEs

## Target Evolution Areas

### Database Connection Management

Current state:

- no connection model
- no connection repository
- no driver abstraction
- no persistence layer

Needed evolution:

- introduce backend packages for connection definitions, repositories, and driver adapters
- create a local settings store for saved connections and app preferences
- separate plaintext form input from stored secret material
- expose connection CRUD and test operations via dedicated Wails services

Suggested shape:

```text
backend/
  config/
  connections/
    service
    repository
    model
    secrets
  drivers/
    mysql/
    postgres/
    sqlite/
```

### Query Execution

Current state:

- no SQL editor workflow
- no query service
- no cancellation or progress model
- no typed result transport

Needed evolution:

- add a query service with request and response DTOs
- separate execution metadata from row payloads
- support cancellation tokens or backend-managed query handles
- emit progress and completion events for long-running operations

Critical rule:

- never pass raw DB driver objects or giant raw result sets directly across the Wails boundary without normalization.

### Result Grid Rendering

Current state:

- table primitives exist
- TanStack Table is installed
- no grid feature exists

Needed evolution:

- build a result-grid component around TanStack Table plus virtualization or paging
- support column typing, sorting, null display, copy/export, and wide-table handling
- keep rendered row windows small; desktop DB clients cannot assume small result sets

Guidance:

- the existing `Table` primitive is a starting point for markup, not the final result-grid architecture.

### Schema Explorer

Current state:

- no metadata fetch layer
- no explorer tree
- no caching

Needed evolution:

- add backend metadata inspection methods per driver
- normalize schemas, tables, columns, indexes, and routines into shared frontend DTOs
- cache explorer data by connection and invalidation scope
- design a navigation/state model for large trees and lazy expansion

### Secure Credential Handling

Current state:

- no secure storage implementation
- build scripts mention signing keychains, but that is unrelated to app user secrets

Needed evolution:

- use OS-backed secure storage for saved database passwords or tokens
- persist only non-sensitive connection metadata in ordinary local app storage
- ensure export/import formats can omit secrets or rehydrate them safely

Critical rule:

- do not store database credentials in plaintext repo files, frontend local storage semantics, or ad hoc JSON config without an explicit security decision.

## Architecture Risks

- `module changeme` and generated binding output under `frontend/bindings/changeme` mean naming and binding paths are not productized yet.
- `frontend/vite.config.ts` contains an `@wails` alias pointing at a path that does not exist in this repository.
- build metadata files still describe a generic starter product.
- the current route surface is too thin to validate actual UX architecture yet.

## Testing Strategy

Current state:

- no app-specific test suite exists

Recommended near-term strategy:

- Go unit tests for DSN parsing, driver adapters, metadata normalization, and query response shaping
- integration tests for query execution and cancellation against local test databases
- targeted frontend tests only after the first real UI flows exist

## Architecture Decision Guidance

- Keep the app monolithic for the MVP; avoid splitting into multiple processes or local HTTP services early.
- Treat Go as the owner of database connectivity, secret storage, and long-running operations.
- Treat React as the owner of workspace UX, panels, tabs, editor interactions, and visual state.
- Normalize everything crossing the bridge into stable app contracts.

---

_Generated using BMAD Method `document-project` workflow_
