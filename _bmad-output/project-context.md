---
project_name: 'aiodb-studio'
user_name: 'Laffy'
date: '2026-03-21'
sections_completed:
  ['technology_stack', 'language_rules', 'framework_rules', 'testing_rules', 'quality_rules', 'workflow_rules', 'anti_patterns']
status: 'complete'
rule_count: 33
optimized_for_llm: true
existing_patterns_found: 11
---

# Project Context for AI Agents

_This file contains critical rules and patterns that AI agents must follow when implementing code in this project. Focus on unobvious details that agents might otherwise miss._

---

## Technology Stack & Versions

- Backend: Go `1.25`, Wails `v3.0.0-alpha.74`, single-process desktop app architecture, current module path still `changeme`.
- Frontend: React `19.2.4`, React DOM `19.2.4`, TypeScript `5.9.x`, Vite `8.0.0-beta.13`, TanStack Router `1.166.7`, TanStack Query `5.90.x`.
- UI stack: Tailwind CSS `4.2.1`, shadcn CLI `4.0.6` with `radix-nova`, Radix UI primitives, `class-variance-authority`, `tailwind-merge`, `sonner`, `next-themes`.
- State and forms: Zustand `5.0.11`, React Hook Form `7.71.2`, Zod `4.3.6`.
- Editing and data UI: Monaco Editor `4.7.0`, TanStack Table `8.21.3`, React Resizable Panels `4.7.2`.
- Wails frontend runtime: `@wailsio/runtime` `3.0.0-alpha.79`.
- Tooling: Bun is the active frontend package manager in Taskfiles, ESLint `10` flat config, React Compiler enabled through `babel-plugin-react-compiler`.

## Architecture Snapshot

- The backend is still starter-grade: [main.go](/home/laffy/Desktop/aiodb-studio/main.go) creates one Wails app, one window, one demo event, and registers one demo service.
- The only backend service today is [greetservice.go](/home/laffy/Desktop/aiodb-studio/greetservice.go); there is no domain layer, persistence layer, driver abstraction, or settings store yet.
- The frontend is more prepared than the backend: file-based TanStack Router, shared providers in [frontend/src/routes/__root.tsx](/home/laffy/Desktop/aiodb-studio/frontend/src/routes/__root.tsx), UI primitives in `frontend/src/components/ui`, and shared helpers under `frontend/src/lib`.
- Wails bindings and router output are generated artifacts. Current examples: `frontend/bindings/**` and [frontend/src/routeTree.gen.ts](/home/laffy/Desktop/aiodb-studio/frontend/src/routeTree.gen.ts).
- This is a desktop app, not a browser app backed by HTTP. The intended app boundary is Go services plus Wails events, not local REST endpoints.

## Critical Implementation Rules

### Language-Specific Rules

- Keep frontend TypeScript strict-clean. `noUnusedLocals`, `noUnusedParameters`, `noUncheckedSideEffectImports`, `erasableSyntaxOnly`, and `strict` are enabled.
- Use `@/*` imports for app code instead of deep relative paths.
- Do not edit generated files manually: `frontend/bindings/**`, `frontend/src/routeTree.gen.ts`, and `frontend/dist/**`.
- New Go methods exposed to the UI must remain Wails-binding-friendly: exported methods on registered service structs with JSON-serializable inputs and outputs.
- Normalize driver-native DB values into stable app DTOs before crossing the Wails bridge.
- Keep transport contracts explicit. Do not pass raw DB handles, channels, or implementation-specific structs to the frontend.

### Framework-Specific Rules

- Treat `main.go` as the composition root only. New business logic should move into dedicated packages or service files instead of accumulating in `main.go`.
- Add backend capabilities through Wails services and events, not ad hoc web servers, unless there is a deliberate architectural reason.
- Long-running DB work must execute in Go and report progress, status, or cancellation through Wails events; do not block the desktop UI on synchronous loops.
- Add frontend screens by creating file-based routes under `frontend/src/routes`; do not hand-edit the generated route tree.
- Preserve the root provider stack unless there is a clear replacement: theme provider, tooltip provider, toaster, router devtools, and query devtools already wrap the app.
- Prefer existing UI primitives and utility patterns: shadcn-style components, `cva`, and `cn()` from [frontend/src/lib/utils.ts](/home/laffy/Desktop/aiodb-studio/frontend/src/lib/utils.ts).
- React Compiler is enabled. Do not add `useMemo` or `useCallback` by default; only add them when profiling or API constraints justify them.
- Prefer TanStack Query for async bridge-backed state and Zustand for local desktop session state.

### Testing Rules

- There is no project test harness yet. Do not use that as a reason to ship large features untested.
- Backend features should add Go tests around DSN parsing, connection lifecycle, query execution, cancellation, and result normalization.
- Frontend test tooling has not been chosen yet. If broad UI work starts, establish one deliberate stack first instead of mixing tools piecemeal.
- For desktop DB-client work, prioritize integration-oriented tests over trivial presentational tests.

### Code Quality & Style Rules

- Match the local file's formatting style when editing. The repo currently mixes starter code and shadcn-generated code; do not mass-reformat unrelated files.
- Keep frontend code split by responsibility: routes, components, hooks, and libs already have clear folders.
- Keep backend package boundaries explicit once they are introduced. Driver adapters, services, models, and persistence should not collapse into one package.
- Prefer desktop-dense, tool-like UI decisions over marketing-site layouts. The product target is developer productivity, not brochure aesthetics.
- Use Monaco for SQL editing if an editor is needed; it is already installed.
- Treat placeholder product metadata as starter residue that must be intentionally replaced, not copied forward.

### Development Workflow Rules

- Use the existing Wails and Taskfile workflow for dev/build/bindings instead of inventing parallel scripts.
- After changing exported Go services or registered events, regenerate bindings before trusting frontend imports.
- Keep the Wails Go package version and the frontend runtime package compatible when upgrading; this repo currently spans alpha versions on both sides.
- Update this project context when architecture stops being starter-grade so later BMAD workflows do not reason from outdated assumptions.
- Packaging and release metadata under `build/config.yml` and the platform folders are still placeholders and require explicit productization before release builds matter.

### Missing Platform Capabilities

- No database driver layer exists yet. The MVP still needs a connection abstraction that can support multiple SQL engines later.
- No secure credential storage exists yet. Desktop secrets must not be stored in plaintext project files.
- No connection manager exists yet: create, edit, test, open, close, and persist connections are all missing.
- No query execution pipeline exists yet: SQL editor wiring, cancellation, timeout handling, result normalization, and error surfacing are all missing.
- No schema explorer or metadata cache exists yet.
- No results-grid strategy exists yet for large datasets; pagination, virtualization, or streaming will be required.
- No local app state persistence exists yet for tabs, recent queries, connection history, or user preferences.
- No destructive-query safeguards exist yet for writes, transactions, bulk actions, or confirmations.

### Product Assumptions & Constraints

- Product direction is desktop-first, free, lightweight, and developer-oriented.
- MVP scope should favor fast local workflows for SQL databases before cloud sync, AI, or NoSQL expansion.
- Future multi-engine support means DB specifics should live behind adapter boundaries from the start.
- Future sync across machines is roadmap only. Current persistence should be local-first and sync-compatible, not sync-dependent.
- Future AI suggestion and autocomplete are optional enhancements. Core querying and database management must work without AI services.

### Critical Don't-Miss Rules

- The repo still contains starter mismatches. `go.mod` says `module changeme`, generated bindings live under `frontend/bindings/changeme`, and [frontend/vite.config.ts](/home/laffy/Desktop/aiodb-studio/frontend/vite.config.ts) contains an `@wails` alias pointing at a path that does not exist in this repo. Do not build new app architecture on top of that alias until the module and binding paths are normalized.
- [main.go](/home/laffy/Desktop/aiodb-studio/main.go) still emits a demo `time` event and uses demo window metadata. Treat this as disposable starter behavior, not domain architecture.
- [build/config.yml](/home/laffy/Desktop/aiodb-studio/build/config.yml) still contains placeholder company, product, identifier, and description values. Do not treat build metadata as production-ready.
- Avoid loading full result sets into React component state by default. Desktop DB clients must assume large tables, slow queries, and cancellation needs.
- Do not assume the current frontend dependency list means the feature exists. Several packages are preinstalled as scaffolding only.

---

## Usage Guidelines

**For AI Agents:**

- Read this file before implementing major code changes.
- Follow the restrictive interpretation when the repo and starter residue disagree.
- Treat generated files and starter placeholders as implementation constraints, not product truth.
- Update this file when new package structure, testing conventions, or DB abstractions become real.

**For Humans:**

- Keep this file lean and focused on rules that prevent agent mistakes.
- Update it when the module path, binding layout, package structure, or release workflow changes.
- Revisit it after the first real DB feature lands; several current sections document absence rather than established architecture.

Last Updated: 2026-03-21
