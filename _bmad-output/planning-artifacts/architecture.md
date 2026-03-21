---
stepsCompleted: [1, 2, 3, 4, 5, 6, 7, 8]
inputDocuments:
  - /home/laffy/Desktop/aiodb-studio/_bmad-output/planning-artifacts/prd.md
  - /home/laffy/Desktop/aiodb-studio/_bmad-output/planning-artifacts/ux-design-specification.md
  - /home/laffy/Desktop/aiodb-studio/_bmad-output/planning-artifacts/product-brief-aiodb-studio-2026-03-21.md
  - /home/laffy/Desktop/aiodb-studio/_bmad-output/project-context.md
  - /home/laffy/Desktop/aiodb-studio/docs/index.md
  - /home/laffy/Desktop/aiodb-studio/docs/project-overview.md
  - /home/laffy/Desktop/aiodb-studio/docs/architecture.md
  - /home/laffy/Desktop/aiodb-studio/docs/component-inventory.md
  - /home/laffy/Desktop/aiodb-studio/docs/development-guide.md
  - /home/laffy/Desktop/aiodb-studio/docs/deployment-guide.md
  - /home/laffy/Desktop/aiodb-studio/docs/source-tree-analysis.md
workflowType: 'architecture'
project_name: 'aiodb-studio'
user_name: 'Laffy'
date: '2026-03-21'
lastStep: 8
status: 'complete'
completedAt: '2026-03-21'
---

# Architecture Decision Document

_This document builds collaboratively through step-by-step discovery. Sections are appended as we work through each architectural decision together._

## Project Context Analysis

### Requirements Overview

**Functional Requirements:**
The product requires 45 functional requirements across eight major capability areas. Architecturally, these resolve into a small but real set of product subsystems: connection management, credential handling, schema exploration, query execution, result inspection, workspace/session continuity, platform lifecycle support, and recovery/error feedback.

The highest-signal functional implication is that this is not just a form-based CRUD desktop app. The architecture must support an active developer workspace with persistent tabs, query execution state, schema browsing, and repeated query/result iteration. The system also needs to support local persistence for recents, favorites, saved queries, and restored workspace state.

**Non-Functional Requirements:**
The architecture is strongly shaped by non-functional requirements:
- fast startup and low memory usage
- responsive query execution and result rendering
- secure non-plaintext credential storage
- consistent behavior across PostgreSQL, MySQL, and SQLite
- desktop-first local operation without cloud dependency
- stable frontend/backend contracts through Wails
- accessibility and clear interaction states in dense desktop UI

These NFRs mean architecture decisions must optimize for lightweight runtime behavior, bounded result handling, explicit DTO design, and OS-appropriate secret storage from the start.

**Scale & Complexity:**
This is a medium-complexity brownfield desktop product. The repo is still close to a starter shell, but the MVP requires several real architectural subsystems rather than one simple monolith module.

- Primary domain: desktop full-stack developer tooling
- Complexity level: medium
- Estimated architectural components: 8-10 core subsystems

### Technical Constraints & Dependencies

The project is constrained by its existing stack and starter residue:
- Go + Wails v3 alpha on the backend/runtime side
- React + TypeScript + TanStack Router/Query + Tailwind + Radix/shadcn-style UI on the frontend
- Monaco, TanStack Table, and resizable panels already installed as intended building blocks
- no HTTP boundary; Wails bridge is the application boundary
- no current domain package structure, persistence layer, secure secret layer, or driver abstraction
- current module/binding setup is still placeholder quality and must be normalized
- frontend strict typing and generated-file boundaries must be respected

### Cross-Cutting Concerns Identified

The following concerns will affect multiple architectural components:
- secure credential storage and separation of metadata from secrets
- normalized cross-database models for connections, schema metadata, query execution, and results
- async execution lifecycle, including loading state, cancellation, and error recovery
- workspace persistence and restored-session behavior
- bounded large-result handling and virtualization-friendly transport
- explicit active-context visibility across connection, schema, tab, and result state
- testability of DSN parsing, adapters, normalization, and execution behavior
- productization of starter residue before it becomes embedded in core architecture

## Starter Template Evaluation

### Primary Technology Domain

Desktop application, specifically a cross-platform native desktop developer tool built with Go + Wails + React.

This is not a generic full-stack or web-app foundation problem. The project already has a working Wails v3 + React starter shell, and the architectural question is whether to retain and normalize that shell or replatform. Based on the confirmed technical preference, the architecture should keep the current Wails starter as the foundation.

### Starter Options Considered

I evaluated the foundation question in the context of current official Wails v3 guidance rather than generic desktop alternatives.

**Option 1: Keep current Wails v3 + React starter and normalize it**
- Aligns with the repo's existing runtime, build tooling, generated bindings flow, and frontend foundation
- Avoids unnecessary platform migration risk
- Preserves the current Tailwind/Radix/shadcn-style UI base and React workspace direction
- Requires deliberate cleanup of starter residue:
  - normalize Go module path
  - fix stale `@wails` alias usage
  - replace placeholder product metadata
  - replace demo service/event behavior
  - establish real backend package boundaries

**Option 2: Re-initialize a fresh Wails v3 React starter and port work into it**
- Could remove some starter residue more cleanly
- Still keeps the same fundamental stack
- Introduces migration overhead with limited architectural benefit given the current repo state

**Option 3: Replatform to another desktop stack**
- Explicitly rejected
- Conflicts with confirmed technical preference to keep the current Wails starter
- Would add significant churn without solving the product's real architectural problems

### Selected Starter: Existing Wails v3 + React Starter (Normalized Brownfield Foundation)

**Rationale for Selection:**
The current repository already uses the correct fundamental stack for the product direction:
- Go for native desktop logic, DB execution, and secret-sensitive work
- Wails for single-process desktop runtime and bridge
- React + TypeScript for the workspace UX
- Tailwind/Radix/shadcn-style UI foundation for compact desktop components

The right architectural move is to retain that foundation and normalize it, not to restart or replatform. The repo's problems are not caused by the stack choice; they are caused by the fact that the stack is still in starter form.

### Reference Initialization Command

If this project were being initialized fresh today using the official Wails v3 flow, the equivalent foundation command would be:

```bash
wails3 init -n aiodb-studio -t react
```

For a repository-backed initialization, official docs also support adding the Git module path during init:

```bash
wails3 init -n aiodb-studio -t react -git github.com/<owner>/aiodb-studio
```

In this brownfield project, however, architecture should assume we are **not** re-initializing. We are keeping the current starter and normalizing it in place.

**Architectural Decisions Provided by Starter:**

**Language & Runtime:**
- Go backend/runtime
- Wails v3 desktop application boundary
- React + TypeScript frontend

**Styling Solution:**
- Vite-based frontend build
- Tailwind-compatible React UI setup already present in repo
- lightweight component composition over heavyweight UI framework adoption

**Build Tooling:**
- `wails3` CLI workflow
- Task-based dev/build/package flow
- generated bindings and frontend build integration

**Testing Framework:**
- no meaningful product test harness yet
- architecture must treat testing as an explicit follow-up requirement, not a starter-provided capability

**Code Organization:**
- starter gives the shell only
- architecture must introduce real backend package boundaries and frontend product modules
- generated bindings remain part of the workflow and must not be edited manually

**Development Experience:**
- hot reload and dev workflow already exist
- React/TypeScript strict frontend environment already exists
- bindings generation is already part of the intended developer flow

### Brownfield Normalization Requirements

Because this is an existing starter-derived repository, the selected foundation comes with mandatory normalization work before deeper implementation:

- replace `module changeme` with the real module path
- regenerate bindings under the normalized module path
- fix stale `@wails` alias assumptions in frontend config
- replace demo `GreetService` and demo events with real product services
- establish backend package structure for connections, query execution, schema inspection, persistence, and secrets
- replace placeholder build metadata with product-specific values

**Note:** In this project, starter initialization is not the first implementation story. The first implementation story should be **foundation normalization of the existing Wails starter**, because the starter already exists and must be converted into a production-ready architectural base.

## Core Architectural Decisions

### Decision Priority Analysis

**Critical Decisions (Block Implementation):**
- Use an embedded local application database for metadata and workspace persistence
- Use OS keyring/keychain storage for secrets
- Standardize Wails services + events as the only app communication boundary
- Standardize database driver choices for PostgreSQL, MySQL, and SQLite
- Split frontend state between TanStack Query and Zustand
- Keep the product monolithic and single-process for MVP
- Normalize the existing starter before feature work

**Important Decisions (Shape Architecture):**
- Use explicit DTOs for all frontend/backend contracts
- Use SQL migrations for local app-state schema evolution
- Keep runtime caches in memory only for MVP
- Use structured local logging only, with no remote telemetry in MVP
- Use Wails events for long-running query lifecycle and cancellation
- Keep release engineering/manual packaging simple for MVP

**Deferred Decisions (Post-MVP):**
- auto-update strategy
- remote telemetry / analytics pipeline
- sync architecture
- multi-result-set advanced handling
- NoSQL extension points beyond initial adapter boundaries
- AI service integration architecture

### Data Architecture

**Operational Databases (User-Connected Databases):**
- PostgreSQL via `github.com/jackc/pgx/v5`
- MySQL via `github.com/go-sql-driver/mysql`
- SQLite via `modernc.org/sqlite`

**Architectural Rationale:**
- PostgreSQL should use `pgx/v5` directly because the product is desktop-native, performance-sensitive, and may benefit from PostgreSQL-specific capabilities beyond bare `database/sql`.
- MySQL should use the standard Go MySQL driver because it is mature, widely used, and integrates cleanly with `database/sql`.
- SQLite should use `modernc.org/sqlite` because it avoids CGO and better fits cross-platform desktop packaging and distribution.

**App-State Persistence:**
- Use an embedded local SQLite application database for:
  - connection metadata (non-secret)
  - recents / favorites
  - saved queries
  - restored tabs and workspace state
  - local preferences and layout state that should survive restarts

**Migrations:**
- Use SQL-file migrations for the local app-state database.
- Migration history should be explicit and versioned in-repo.

**Caching Strategy:**
- Use in-memory caches only for MVP:
  - schema metadata cache by connection
  - table preview cache where useful
  - short-lived execution/result metadata caches
- Do not introduce external caches or distributed cache patterns.

### Authentication & Security

**Authentication Model:**
- No app-level user authentication in MVP.
- The product is a local desktop client, not a multi-user SaaS control plane.

**Secret Storage:**
- Store sensitive credentials in OS-backed secure storage via `github.com/zalando/go-keyring`.
- Store non-sensitive connection metadata separately in the local app-state database.

**Security Pattern:**
- Connection definitions must reference secrets indirectly rather than storing plaintext credentials in the app-state store.
- Logs and errors must never emit secret values.
- Security posture should be accurate and pragmatic: OS-provided secret protection, not custom cryptographic marketing.

**Authorization Pattern:**
- Authorization is delegated to the target database system itself, not implemented as an internal app RBAC system in MVP.

### API & Communication Patterns

**Application Boundary:**
- No REST API
- No GraphQL
- No internal HTTP server by default

**Primary Communication Pattern:**
- Wails exported service methods for:
  - connection CRUD
  - connection testing
  - schema reads
  - query execution commands
  - saved query / workspace persistence operations

**Async Execution Pattern:**
- Use Wails events for long-running execution lifecycle:
  - query started
  - query progress / status
  - query finished
  - query failed
  - query cancelled

**Error Handling Standard:**
- Service responses should use explicit DTOs with stable status/error fields.
- Driver-native errors must be normalized before crossing the bridge.

**Contract Pattern:**
- Every frontend/backend contract should use app-defined DTOs.
- No raw driver handles, row iterators, or implementation-native structs cross the Wails boundary.

### Frontend Architecture

**State Management:**
- `TanStack Query` for backend-backed async reads and cacheable fetches:
  - schema trees
  - table previews
  - connection metadata reads
  - saved query loads
- `Zustand` for local workspace/session state:
  - open tabs
  - active tab
  - active connection context
  - layout split sizes
  - dirty state
  - restore-state behavior
  - local editor/session coordination

**Routing Strategy:**
- Keep routing minimal.
- Use one primary workspace route and only a small number of auxiliary routes if needed.
- The UX is workspace-centered, not route-centered.

**Component Architecture:**
- Keep generic UI primitives under the existing design-system layer.
- Build product components separately for:
  - `ConnectionSchemaTree`
  - `QueryWorkspaceShell`
  - `QueryTabs`
  - `SqlEditorIntegration`
  - `ResultGrid`
  - `ExecutionAndErrorStatusSurfaces`
  - `EmptyAndRestoreStateSurfaces`
  - `ConnectionFormDialog`

**Performance Strategy:**
- Do not store large result sets wholesale in React component state.
- Use bounded transport and virtualization-aware rendering patterns.
- Preserve editor focus and layout stability during execution.

### Infrastructure & Deployment

**Deployment Strategy:**
- Local/manual packaging first for MVP
- No auto-update pipeline in MVP
- Cross-platform packaging remains in scope, but release engineering stays deliberately simple

**Environment Configuration:**
- Local config only
- No required cloud service dependency for core app behavior
- Platform-specific storage paths must be explicit and stable

**Logging & Monitoring:**
- Use structured local logging only in MVP.
- No remote telemetry or observability service integration by default.
- Logs should support local debugging of:
  - connection lifecycle
  - schema load failures
  - execution failures
  - restore-state failures

**Scaling Strategy:**
- Single-process desktop app
- No service decomposition, no local sidecars, no microservices
- Scale concerns are local runtime responsiveness and bounded memory usage, not horizontal infrastructure scaling

### Decision Impact Analysis

**Implementation Sequence:**
1. Normalize starter residue (`module`, bindings, aliases, metadata, demo service removal)
2. Establish backend package boundaries and app-state SQLite store
3. Add secret storage integration
4. Add connection service and repository layer
5. Add schema inspection adapters and DTO normalization
6. Add query execution pipeline with Wails event lifecycle
7. Add frontend workspace state architecture and product components
8. Add result-grid bounded rendering strategy
9. Add logging, tests, and packaging cleanup around the new architecture

**Cross-Component Dependencies:**
- Secret storage affects connection repository design and connection DTO shape.
- Driver choice affects adapter boundaries, schema normalization, and query result normalization.
- App-state SQLite affects restore-state, saved queries, recents, and layout persistence.
- Wails events affect query execution lifecycle, cancellation model, and UI feedback design.
- Frontend state split affects tabs, restoration, schema navigation, and result rendering coordination.
- Starter normalization must happen early because bindings, module path, and config assumptions affect both frontend and backend implementation.

## Implementation Patterns & Consistency Rules

### Pattern Categories Defined

**Critical Conflict Points Identified:**
The highest-risk implementation conflict areas for AI agents in this project are:
- bridge DTO naming and serialization conventions
- backend package boundaries and domain ownership
- Wails event naming and payload structure
- separation between persistence models, domain models, and bridge DTOs
- test placement and scope
- error handling and service-response behavior
- date/time normalization across backend and frontend
- structured logging field consistency

These must be standardized so multiple agents can implement different product slices without drifting into incompatible conventions.

### Naming Patterns

**Database Naming Conventions:**
- Local app-state database tables and columns should use `snake_case`.
- Foreign keys should use explicit suffixes such as `connection_id`, `query_tab_id`.
- Index naming should be consistent and descriptive, e.g. `idx_connections_name`, `idx_saved_queries_updated_at`.

**API / Bridge Naming Conventions:**
- All DTO fields crossing the Wails bridge should use `camelCase`.
- Service method inputs/outputs should be intentionally shaped for frontend consumption, not mirror raw DB-driver structures.
- Date/time fields crossing the bridge should always be ISO 8601 strings in UTC.

**Code Naming Conventions:**
- Go package names: all lowercase, short, domain-oriented
- Go filenames: `snake_case.go`
- React component files: `PascalCase.tsx`
- Non-component frontend utilities/hooks/libs should follow existing repo conventions, with component boundaries kept obvious

### Structure Patterns

**Project Organization:**
The backend should be organized primarily by feature/domain, not by horizontal technical layer.

Preferred top-level backend domains:
- `connections`
- `queries`
- `schema`
- `workspace`

Each domain may contain its own internal service/model/repository/adapter files as needed.

This avoids a generic “services” or “repositories” dumping ground and keeps ownership explicit.

**File Structure Patterns:**
- Go tests should be co-located as `*_test.go`
- Frontend tests, when introduced, should be co-located with the related feature or component
- Generated files remain separate and must never be edited manually
- Shared frontend UI primitives remain under the existing design-system path
- Product-specific components should live in clearly named feature-oriented frontend areas

### Format Patterns

**Service Response Formats:**
- Prefer direct success payloads from Wails services
- Use normal Go error returns / rejected bridge calls for failures
- Do not introduce `{ data, error }` response envelopes unless a specific cross-cutting need emerges later

**Data Exchange Formats:**
- Bridge DTOs use `camelCase`
- Date/time values use ISO 8601 UTC strings
- Nullability should be explicit and preserved through DTO shaping
- Driver-native values must be normalized before crossing the bridge
- Persistence models, domain models, and DTOs must not be treated as interchangeable

### Communication Patterns

**Event System Patterns:**
- Use dotted Wails event names:
  - `query.started`
  - `query.finished`
  - `query.failed`
  - `query.cancelled`
  - `connection.updated`
- Event names should be grouped by domain and action
- Event payloads should use explicit DTO-style structures, not ad hoc maps where avoidable
- Long-running workflows should prefer event-driven progress/status over blocking bridge calls

**State Management Patterns:**
- TanStack Query owns cacheable async read state from backend services
- Zustand owns local workspace/session state
- Large result data should not be copied broadly through React state by default
- State naming should reflect domain concepts (`activeConnectionId`, `activeTabId`, `isExecuting`) rather than vague UI-only labels

### Process Patterns

**Error Handling Patterns:**
- Go services return explicit success payloads and idiomatic errors
- Errors shown to users must be normalized and actionable
- Internal logs may contain richer diagnostic information, but user-facing messages should remain clear and bounded
- Recovery actions should stay close to the failing surface where possible

**Loading State Patterns:**
- Long-running operations should emit immediate visible feedback
- Query execution should show running state near the result surface and optionally in the status bar
- Loading states should be explicit but low-noise
- UI should avoid hidden or ambiguous in-progress states

### Enforcement Guidelines

**All AI Agents MUST:**
- use `camelCase` for bridge DTO fields
- keep backend code organized by domain first
- separate persistence models, domain models, and bridge DTOs
- use dotted event names for Wails events
- standardize date/time output as ISO 8601 UTC strings
- co-locate tests with the code they verify
- keep success payloads direct and use normal error returns for failures
- preserve structured logging fields consistently across domains

**Pattern Enforcement:**
- PRs and implementation stories should reference these rules explicitly
- New DTOs, events, and models should be reviewed against naming and boundary rules
- Any intentional deviation should be documented in the architecture doc or story context before implementation

### Pattern Examples

**Good Examples:**
- Go package: `connections`
- Go file: `connection_service.go`
- React component: `ConnectionFormDialog.tsx`
- Event name: `query.started`
- DTO field: `connectionId`
- Time field: `startedAt: "2026-03-21T10:15:00Z"`

**Anti-Patterns:**
- mixing `snake_case` and `camelCase` in bridge payloads
- generic backend directories like `services/` owning unrelated domains
- reusing persistence records directly as UI DTOs
- event names like `QueryStarted` or inconsistent one-off naming
- storing local app-state structs and runtime DB execution structs as the same model type
- wrapping every service response in redundant envelope objects without a real need

## Project Structure & Boundaries

### Complete Project Directory Structure

```text
aiodb-studio/
├── README.md
├── Taskfile.yml
├── go.mod
├── go.sum
├── main.go
├── app_service.go
├── build/
│   ├── config.yml
│   ├── Taskfile.yml
│   ├── darwin/
│   ├── linux/
│   ├── windows/
│   ├── android/
│   ├── ios/
│   └── appicon.icon/
├── docs/
├── internal/
│   ├── appstate/
│   │   ├── db.go
│   │   ├── migrations.go
│   │   ├── models.go
│   │   └── migrations/
│   │       ├── 0001_initial.sql
│   │       ├── 0002_saved_queries.sql
│   │       └── 0003_workspace_state.sql
│   ├── connections/
│   │   ├── service.go
│   │   ├── repository.go
│   │   ├── models.go
│   │   ├── dto.go
│   │   ├── validation.go
│   │   └── service_test.go
│   ├── drivers/
│   │   ├── postgres/
│   │   │   ├── connector.go
│   │   │   ├── schema.go
│   │   │   └── connector_test.go
│   │   ├── mysql/
│   │   │   ├── connector.go
│   │   │   ├── schema.go
│   │   │   └── connector_test.go
│   │   └── sqlite/
│   │       ├── connector.go
│   │       ├── schema.go
│   │       └── connector_test.go
│   ├── logging/
│   │   ├── logger.go
│   │   └── fields.go
│   ├── queries/
│   │   ├── service.go
│   │   ├── execution.go
│   │   ├── cancellation.go
│   │   ├── normalization.go
│   │   ├── dto.go
│   │   └── service_test.go
│   ├── schema/
│   │   ├── service.go
│   │   ├── cache.go
│   │   ├── dto.go
│   │   └── service_test.go
│   ├── secrets/
│   │   ├── keyring_store.go
│   │   ├── models.go
│   │   └── keyring_store_test.go
│   ├── shared/
│   │   ├── errors.go
│   │   ├── time.go
│   │   ├── ids.go
│   │   └── types.go
│   └── workspace/
│       ├── service.go
│       ├── repository.go
│       ├── models.go
│       ├── dto.go
│       └── service_test.go
├── frontend/
│   ├── package.json
│   ├── bun.lock
│   ├── vite.config.ts
│   ├── eslint.config.js
│   ├── tsconfig.json
│   ├── bindings/
│   │   └── aiodb_studio/
│   ├── public/
│   └── src/
│       ├── main.tsx
│       ├── index.css
│       ├── routeTree.gen.ts
│       ├── routes/
│       │   ├── __root.tsx
│       │   ├── index.tsx
│       │   └── settings.tsx
│       ├── components/
│       │   ├── theme-provider.tsx
│       │   ├── ui/
│       │   └── workspace/
│       │       ├── QueryWorkspaceShell.tsx
│       │       ├── QueryTabs.tsx
│       │       ├── ConnectionSchemaTree.tsx
│       │       ├── ResultGrid.tsx
│       │       ├── ExecutionStatusBar.tsx
│       │       ├── EmptyWorkspaceState.tsx
│       │       ├── RestoreStateBanner.tsx
│       │       └── ConnectionFormDialog.tsx
│       ├── features/
│       │   ├── connections/
│       │   │   ├── api.ts
│       │   │   ├── hooks.ts
│       │   │   ├── types.ts
│       │   │   └── components/
│       │   ├── queries/
│       │   │   ├── api.ts
│       │   │   ├── hooks.ts
│       │   │   ├── events.ts
│       │   │   ├── types.ts
│       │   │   └── components/
│       │   ├── schema/
│       │   │   ├── api.ts
│       │   │   ├── hooks.ts
│       │   │   ├── types.ts
│       │   │   └── components/
│       │   └── workspace/
│       │       ├── api.ts
│       │       ├── hooks.ts
│       │       ├── types.ts
│       │       └── components/
│       ├── stores/
│       │   ├── workspace-store.ts
│       │   ├── tabs-store.ts
│       │   └── layout-store.ts
│       ├── hooks/
│       │   ├── useQueryExecutionEvents.ts
│       │   └── useKeyboardShortcuts.ts
│       ├── lib/
│       │   ├── utils.ts
│       │   ├── dto.ts
│       │   ├── time.ts
│       │   └── errors.ts
│       ├── types/
│       │   ├── dto.ts
│       │   └── ui.ts
│       └── tests/
│           └── e2e/
├── scripts/
│   ├── dev/
│   └── build/
└── .github/
    └── workflows/
        └── ci.yml
```

### Architectural Boundaries

**Application Composition Boundary**
- `main.go` remains the composition root only.
- `main.go` wires Wails app/window setup and registers exported services.
- Product logic must not accumulate in `main.go`.

**Backend Domain Boundaries**
- `internal/connections` owns connection definitions, validation, test-connection behavior, and metadata persistence contracts.
- `internal/queries` owns query execution, cancellation, result normalization, and execution lifecycle.
- `internal/schema` owns metadata exploration, schema/tree DTOs, and metadata cache coordination.
- `internal/workspace` owns saved tabs, saved queries, favorites/recents, restore-state behavior, and workspace persistence logic.
- `internal/secrets` owns OS keyring integration only.
- `internal/appstate` owns the local SQLite app-state database and migrations.
- `internal/drivers` owns engine-specific adapters and must not leak driver-native structs across domain boundaries.

**Frontend Boundaries**
- `frontend/src/components/ui` remains generic design-system primitives only.
- `frontend/src/components/workspace` contains product-specific shared desktop components.
- `frontend/src/features/*` contains feature-domain bridge logic, hooks, types, and subcomponents.
- `frontend/src/stores` owns local Zustand workspace/session state only.
- `frontend/src/routes` owns navigation entry points, not product domain logic.

### Requirements to Structure Mapping

**Connection Management**
- Backend: `internal/connections`, `internal/secrets`, `internal/appstate`
- Frontend: `frontend/src/features/connections`, `ConnectionFormDialog.tsx`

**Schema Exploration**
- Backend: `internal/schema`, `internal/drivers/*`
- Frontend: `frontend/src/features/schema`, `ConnectionSchemaTree.tsx`

**Query Workspace & Execution**
- Backend: `internal/queries`
- Frontend: `frontend/src/features/queries`, `QueryTabs.tsx`, `QueryWorkspaceShell.tsx`, Monaco integration

**Results Inspection**
- Backend: `internal/queries/normalization.go`
- Frontend: `ResultGrid.tsx`, query feature hooks/types

**Session Continuity & Productivity**
- Backend: `internal/workspace`, `internal/appstate`
- Frontend: `frontend/src/features/workspace`, Zustand stores, restore-state components

**Security & Secret Handling**
- Backend: `internal/secrets`, `internal/connections`
- Frontend: connection forms only; no secret persistence logic in frontend state

### Integration Points

**Internal Communication**
- Frontend calls exported Wails services for command/query operations.
- Long-running query lifecycle uses Wails events with dotted names such as:
  - `query.started`
  - `query.finished`
  - `query.failed`
  - `query.cancelled`
  - `connection.updated`

**External Integrations**
- PostgreSQL via `pgx/v5`
- MySQL via `go-sql-driver/mysql`
- SQLite via `modernc.org/sqlite`
- OS keyring via `zalando/go-keyring`

**Data Flow**
- Driver-native values -> domain normalization -> bridge DTOs -> frontend query/schema/workspace layers
- Frontend workspace actions -> Wails service calls -> backend domain services -> app-state persistence / DB execution -> normalized results -> frontend rendering
- Execution progress/errors -> Wails events -> frontend event hooks -> Zustand/Query/UI feedback surfaces

### File Organization Patterns

**Configuration Files**
- Root-level config remains for build/runtime/project setup.
- App-state migrations live under `internal/appstate/migrations/`.
- Frontend feature config should stay close to feature modules rather than global dumping grounds.

**Source Organization**
- Backend: domain-first under `internal/`
- Frontend: route shell + feature modules + workspace components
- Shared cross-domain utilities only under `internal/shared` or `frontend/src/lib` when they are truly generic

**Test Organization**
- Go tests co-located as `*_test.go`
- Frontend tests co-located with features/components when introduced
- E2E flows under `frontend/src/tests/e2e` or a deliberate top-level frontend test package once chosen

**Asset Organization**
- Build/platform assets stay under `build/`
- Frontend static assets stay under `frontend/public/`
- Product visual artifacts generated by BMAD remain under `_bmad-output/planning-artifacts/`

### Development Workflow Integration

**Development Server Structure**
- Root `task dev` remains the primary entrypoint
- Backend service changes require bindings regeneration
- Frontend product modules should consume generated bindings, not hand-written bridge shims that bypass Wails patterns

**Build Process Structure**
- `build/Taskfile.yml` remains authoritative for dev/build/package flow
- Generated bindings must move from starter naming to normalized module naming early
- Architecture assumes frontend output remains embedded via Wails

**Deployment Structure**
- Manual packaging remains acceptable for MVP
- `build/config.yml` and platform metadata must be normalized as part of foundation cleanup
- Local storage paths and keyring use must stay compatible with macOS, Windows, and Linux packaging behavior

## Architecture Validation Results

### Coherence Validation ✅

**Decision Compatibility:**
The core technology and architecture decisions are compatible with each other:
- Wails v3 + Go + React remains the correct stack for a desktop-first SQL client
- driver choices align with the product's multi-engine MVP and cross-platform packaging needs
- local app-state SQLite plus OS keyring aligns with local-first persistence and secret separation
- TanStack Query + Zustand aligns with the workspace model and bridge-backed state needs
- dotted Wails events, direct service payloads, and explicit DTO separation align with the chosen communication model

**Pattern Consistency:**
The implementation patterns support the architecture coherently:
- bridge DTOs, event naming, and date/time formats are normalized
- domain-first backend structure matches the chosen package organization
- frontend feature boundaries and workspace component boundaries align with UX requirements
- testing, logging, and model separation rules reduce agent-level ambiguity

**Structure Alignment:**
The proposed structure supports the chosen architecture:
- backend domains map directly to the major functional areas in the PRD
- frontend modules and workspace components map directly to the UX specification
- build, packaging, and generated-binding constraints are respected
- integration points are explicit enough for implementation handoff

### Requirements Coverage Validation ✅

**Feature Coverage:**
All major MVP feature areas are architecturally supported:
- connection create/edit/test/persist
- schema browsing and table preview
- query execution and cancellation lifecycle
- result rendering with bounded/virtualized handling
- saved state, recents, favorites, tabs, and restore behavior
- connection error and query error recovery

**Functional Requirements Coverage:**
The architecture covers all FR categories defined in the PRD:
- connection management
- authentication and credential handling
- database exploration
- query workspace
- results inspection
- session continuity and productivity
- platform and lifecycle support
- recovery and reliability flows

**Non-Functional Requirements Coverage:**
The architecture addresses the key NFRs:
- performance through single-process local architecture and bounded result handling
- security through OS keyring and separation of metadata from secrets
- maintainability through domain-first package boundaries and explicit DTO separation
- platform compatibility through Wails-native desktop architecture
- accessibility through frontend architectural support for keyboard-first and visible-focus behavior

### Implementation Readiness Validation ✅

**Decision Completeness:**
Critical implementation decisions are now documented:
- retained foundation stack
- driver selection
- persistence strategy
- secrets strategy
- state management split
- bridge contract rules
- package boundaries
- logging baseline
- migration strategy

**Structure Completeness:**
The project structure is concrete and implementation-oriented rather than generic. It identifies:
- backend domains
- frontend feature areas
- workspace component ownership
- app-state and secrets layers
- test locations
- integration boundaries

**Pattern Completeness:**
The architecture includes explicit rules for:
- naming
- DTO formats
- event naming
- response style
- date/time transport
- model separation
- logging fields
- test placement

These rules are sufficient to prevent the most likely multi-agent implementation conflicts.

### Gap Analysis Results

**Critical Gaps:** None identified that block implementation.

**Important Gaps:**
- module/binding normalization must be treated as the first implementation step
- actual cross-platform validation of `modernc.org/sqlite` should occur once feature code exists
- frontend test-runner selection remains deferred and should be resolved before broader frontend automation work

**Nice-to-Have Gaps:**
- richer packaging/release engineering detail
- expanded frontend testing architecture
- post-MVP extension architecture for sync, NoSQL, and AI features

### Validation Issues Addressed

- The starter-template residue problem is explicitly accounted for rather than ignored.
- Model-boundary confusion is addressed through persistence/domain/DTO separation.
- Async execution ambiguity is addressed through Wails event lifecycle rules.
- Cross-platform local-state and secret handling are both covered explicitly.

### Architecture Completeness Checklist

**✅ Requirements Analysis**
- [x] Project context thoroughly analyzed
- [x] Scale and complexity assessed
- [x] Technical constraints identified
- [x] Cross-cutting concerns mapped

**✅ Architectural Decisions**
- [x] Critical decisions documented with versions or current baselines
- [x] Technology stack fully specified
- [x] Integration patterns defined
- [x] Performance and security considerations addressed

**✅ Implementation Patterns**
- [x] Naming conventions established
- [x] Structure patterns defined
- [x] Communication patterns specified
- [x] Process patterns documented

**✅ Project Structure**
- [x] Complete directory structure defined
- [x] Component boundaries established
- [x] Integration points mapped
- [x] Requirements-to-structure mapping completed

### Architecture Readiness Assessment

**Overall Status:** READY FOR IMPLEMENTATION

**Confidence Level:** High

**Key Strengths:**
- strong alignment between PRD, UX, and technical structure
- explicit bridge contract and model separation rules
- domain-first backend organization
- desktop-first runtime and persistence strategy that matches product goals
- clear first implementation priority around foundation normalization

**Areas for Future Enhancement:**
- richer packaging/release engineering detail
- expanded frontend testing architecture
- post-MVP extension architecture for sync, NoSQL, and AI features

### Implementation Handoff

**AI Agent Guidelines:**
- Follow the documented package boundaries exactly.
- Normalize starter residue before deeper feature work.
- Treat DTOs, persistence models, and domain models as separate artifacts.
- Use dotted Wails event names and direct success payloads consistently.
- Keep frontend result handling bounded and virtualization-aware.

**First Implementation Priority:**
Foundation normalization of the existing Wails starter:
- replace `module changeme`
- regenerate bindings under the normalized module path
- fix stale frontend alias assumptions
- remove demo service/event behavior
- establish the initial `internal/` domain structure
