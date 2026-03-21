# aiodb-studio - Project Overview

**Date:** 2026-03-21
**Type:** desktop
**Architecture:** monolithic Wails desktop app with React frontend and Go backend

## Executive Summary

`aiodb-studio` is currently a Wails v3 starter application being repurposed as the foundation for a desktop database client for developers. The codebase already has a stronger frontend scaffold than backend domain logic: the React side includes routing, theming, shared UI primitives, and query-state infrastructure, while the Go side still exposes only a demo service and a demo event.

This makes the repository a good shell for an MVP desktop database client, but not yet a database product. The next architectural work needs to create a real backend domain around connections, queries, metadata, secure local storage, and high-volume result handling.

## Project Classification

- **Repository Type:** monolith
- **Project Type(s):** desktop
- **Primary Language(s):** Go, TypeScript
- **Architecture Pattern:** native desktop shell with Wails service bridge and React single-window frontend

## Technology Stack Summary

| Category | Technology | Version | Justification |
|---|---|---:|---|
| Desktop runtime | Wails | `v3.0.0-alpha.74` | Main application runtime and Go-to-frontend bridge |
| Backend language | Go | `1.25` | Native desktop logic, service registration, app bootstrap |
| Frontend framework | React | `19.2.4` | Main UI framework |
| Frontend language | TypeScript | `5.9.x` | Strict frontend typing |
| Bundler | Vite | `8.0.0-beta.13` | Frontend dev/build |
| Routing | TanStack Router | `1.166.7` | File-based route generation |
| Async client state | TanStack Query | `5.90.x` | Query client provider already configured |
| UI styling | Tailwind CSS | `4.2.1` | Global styling and tokens |
| UI primitives | Radix UI + shadcn-style components | current deps | Shared controls and form/table primitives |
| Local state option | Zustand | `5.0.11` | Installed but not yet used |
| Forms and validation | React Hook Form + Zod | current deps | Installed for future form flows |
| Code editor | Monaco Editor | `4.7.0` | Suitable future SQL editor foundation |
| Data table | TanStack Table | `8.21.3` | Suitable future result grid foundation |
| Package manager | Bun | current lockfile/task usage | Used in frontend build tasks |

## Key Features

### Current Features

- Native desktop bootstrap via Wails.
- One registered demo Go service: `GreetService`.
- One demo application event: `time`.
- React root with router, theme provider, tooltip provider, toaster, and React Query provider.
- Shared UI primitives for forms, selects, tooltips, and basic tables.
- Cross-platform packaging scaffolding for macOS, Windows, Linux, Android, and iOS.

### Intended Product Direction

- Free and lightweight desktop database client.
- Developer-oriented workflows inspired by tools like Navicat, DBeaver, and DBGrid.
- MVP first, with future room for sync, NoSQL, AI suggestion, and AI autocomplete.

## Architecture Highlights

- Backend and frontend communicate through the Wails bridge, not HTTP.
- Backend logic currently lives at the application root; no real package layering exists yet.
- Frontend already has a reusable shell and dependency set for building a complex desktop tool.
- Generated bindings and generated router files are important build artifacts and should not be edited directly.
- The repo still contains starter-template residue, including placeholder metadata and a stale module/binding path setup.

## Development Overview

### Prerequisites

- Go `1.25+`
- Wails v3 CLI
- Bun
- Platform-specific Wails dependencies for local desktop builds

### Getting Started

Use the root `Taskfile.yml` for normal workflows. The project delegates most real build behavior to `build/Taskfile.yml`, which installs frontend dependencies, generates Wails bindings, builds the frontend, and runs Wails dev/build/package commands.

### Key Commands

- **Install:** `cd frontend && bun install`
- **Dev:** `task dev`
- **Build:** `task build`
- **Test:** no project test suite is defined yet

## Repository Structure

The repository is a single desktop app with three meaningful layers:

- Root Go application files for bootstrap and native service registration.
- `frontend/` for React UI, generated bindings, and Vite-based frontend tooling.
- `build/` for Wails packaging, platform tasks, and release metadata.

## Documentation Map

For detailed information, see:

- [index.md](./index.md) - Master documentation index
- [architecture.md](./architecture.md) - Current and target architecture
- [source-tree-analysis.md](./source-tree-analysis.md) - Directory structure and responsibilities
- [component-inventory.md](./component-inventory.md) - UI shell and shared component inventory
- [development-guide.md](./development-guide.md) - Local development and build workflow
- [deployment-guide.md](./deployment-guide.md) - Packaging and release scaffolding

---

_Generated using BMAD Method `document-project` workflow_
