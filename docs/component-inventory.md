# aiodb-studio - Component Inventory

**Date:** 2026-03-21
**Scope:** current frontend shell and reusable UI primitives

## Inventory Summary

The frontend currently contains a starter but useful component foundation. It is not yet a product UI, but it already includes enough shared pieces to build the first connection management and query workspace flows without introducing a second UI system.

## App Shell Components

### Root Shell

- **File:** [frontend/src/routes/__root.tsx](/home/laffy/Desktop/aiodb-studio/frontend/src/routes/__root.tsx)
- **Purpose:** wraps the entire UI in providers and renders the active route outlet.
- **Reusable:** yes
- **Notes:** this is the correct place for app-wide shell composition such as split-panel layout, global shortcuts, and top-level notifications.

### Theme Provider

- **File:** [frontend/src/components/theme-provider.tsx](/home/laffy/Desktop/aiodb-studio/frontend/src/components/theme-provider.tsx)
- **Purpose:** app-wide theme integration using `next-themes`.
- **Reusable:** yes
- **Notes:** useful for eventual light/dark or system theme support in a desktop tool UI.

### Toaster

- **File:** [frontend/src/components/ui/sonner.tsx](/home/laffy/Desktop/aiodb-studio/frontend/src/components/ui/sonner.tsx)
- **Purpose:** standardized toast notifications with theme support and icon mapping.
- **Reusable:** yes
- **Notes:** should become the default feedback channel for connection tests, query errors, save events, and background task updates.

## Form and Input Components

These are the most immediately useful primitives for an MVP desktop DB client.

- **Button:** `frontend/src/components/ui/button.tsx`
- **Input:** `frontend/src/components/ui/input.tsx`
- **Textarea:** `frontend/src/components/ui/textarea.tsx`
- **Label:** `frontend/src/components/ui/label.tsx`
- **Field:** `frontend/src/components/ui/field.tsx`
- **Input Group:** `frontend/src/components/ui/input-group.tsx`
- **Select / Native Select / Radio Group:** `frontend/src/components/ui/select.tsx`, `native-select.tsx`, `radio-group.tsx`

Recommended product use:

- connection forms
- query option forms
- settings screens
- destructive-action confirmations

## Table and Data Display Components

### Base Table Primitive

- **File:** [frontend/src/components/ui/table.tsx](/home/laffy/Desktop/aiodb-studio/frontend/src/components/ui/table.tsx)
- **Purpose:** shared semantic table wrapper and subcomponents.
- **Reusable:** partially
- **Notes:** this is a good low-level building block, but it is not a production result grid by itself.

### Result Grid Readiness

Installed dependencies already support a more capable grid:

- `@tanstack/react-table`
- `react-resizable-panels`
- `@monaco-editor/react`

What still needs to be built:

- grid virtualization or paging
- sticky headers and column resizing
- result metadata display
- cell formatting by data type
- large result-set behavior
- copy/export actions

## Utility and UX Components

- **Tooltip:** `frontend/src/components/ui/tooltip.tsx`
- **Separator:** `frontend/src/components/ui/separator.tsx`
- **Kbd:** `frontend/src/components/ui/kbd.tsx`
- **Context Menu:** `frontend/src/components/ui/context-menu.tsx`

These components are particularly useful for a developer tool UI where shortcuts, context actions, and dense affordances matter.

## Current Route Components

### About Route

- **File:** [frontend/src/routes/about.tsx](/home/laffy/Desktop/aiodb-studio/frontend/src/routes/about.tsx)
- **Purpose:** starter/demo route only.
- **Reusable:** no
- **Notes:** should be replaced or expanded as real product routes appear.

## State-Related Infrastructure

- **React Query provider:** configured in [frontend/src/main.tsx](/home/laffy/Desktop/aiodb-studio/frontend/src/main.tsx)
- **Zustand:** installed but not yet used
- **Stores directory:** `frontend/src/stores/` exists but is empty
- **Types directory:** `frontend/src/types/` exists but is empty

## Reuse Strategy for the Desktop DB Client

### Reusable As-Is

- button, input, textarea, select, tooltip, toaster, label, field, separator

### Reusable With Composition

- root shell
- context menu
- base table primitive
- input group

### Needs New Product Components

- connection sidebar and connection list
- connection editor dialog
- SQL editor pane
- query tabs and tab history
- result grid
- schema tree explorer
- execution status bar
- secrets/credential prompts

## Recommended First Product Components

1. `ConnectionList`
2. `ConnectionDialog`
3. `WorkspaceLayout`
4. `QueryEditor`
5. `ResultGrid`
6. `SchemaExplorer`

These should be built on top of the existing UI primitives rather than introducing a second design system.

---

_Generated using BMAD Method `document-project` workflow_
