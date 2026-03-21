---
stepsCompleted: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]
lastStep: 14
inputDocuments:
  - /home/laffy/Desktop/aiodb-studio/_bmad-output/planning-artifacts/prd.md
  - /home/laffy/Desktop/aiodb-studio/_bmad-output/planning-artifacts/product-brief-aiodb-studio-2026-03-21.md
  - /home/laffy/Desktop/aiodb-studio/_bmad-output/project-context.md
  - /home/laffy/Desktop/aiodb-studio/docs/index.md
  - /home/laffy/Desktop/aiodb-studio/docs/project-overview.md
  - /home/laffy/Desktop/aiodb-studio/docs/architecture.md
  - /home/laffy/Desktop/aiodb-studio/docs/component-inventory.md
  - /home/laffy/Desktop/aiodb-studio/docs/development-guide.md
  - /home/laffy/Desktop/aiodb-studio/docs/deployment-guide.md
  - /home/laffy/Desktop/aiodb-studio/docs/source-tree-analysis.md
---

# UX Design Specification aiodb-studio

**Author:** Laffy
**Date:** 2026-03-21

---

<!-- UX design content will be appended sequentially through collaborative workflow steps -->

## Executive Summary

### Project Vision

aiodb-studio is a lightweight desktop database client for developers that prioritizes speed, clarity, and focused execution over feature breadth. The UX goal is to make common local and development database tasks feel immediate: launch the app, open or create a connection, inspect database structure, run SQL, and view results without lag, clutter, or workflow friction.

The product should feel like a calm, developer-oriented workspace rather than a bloated enterprise database suite. It should deliver an IDE-style layout with a persistent sidebar and main work area, while still making first-use connection setup simple through an onboarding state embedded directly in the workspace.

### Target Users

The primary users are developers, solo builders, backend engineers, full-stack engineers, and DevOps-oriented users who need fast access to local and development databases. They are technically comfortable, do not need heavy handholding, and value speed, predictability, keyboard efficiency, and low-friction repetition.

These users often return to the same core workflows: selecting a known connection, browsing schemas and tables, running ad hoc SQL, inspecting results, and returning to prior work context. They are especially sensitive to UI clutter, laggy rendering, slow startup, and tools that prioritize breadth over the core tasks they perform every day.

### Key Design Challenges

- The UI must feel lightweight and calm while still supporting an IDE-style workspace with sidebar navigation, query editing, and result inspection.
- The first-use experience must live inside the main workspace without feeling like a separate onboarding product or interruptive setup wizard.
- The schema explorer, query editor, and result grid must feel tightly integrated so users can move between structure and execution without context loss or friction.
- The product must support keyboard-friendly workflows and fast repeat actions, not just point-and-click interaction.
- Result handling must feel responsive and trustworthy even when datasets are realistic rather than tiny.

### Design Opportunities

- A persistent workspace with a clean empty state can make connection setup feel immediate while preserving the product's long-term IDE-like identity.
- A restrained, distraction-free visual hierarchy can differentiate the product from cluttered incumbents and reinforce the lightweight positioning from the first launch.
- Tight coupling between schema browsing, query tabs, and result inspection can create a noticeably faster developer workflow than tools that separate those tasks awkwardly.
- Thoughtful keyboard support and low-friction recents/favorites flows can create strong repeat-use loyalty without requiring broad feature complexity.

## Core User Experience

### Defining Experience

The defining experience of aiodb-studio is writing SQL, executing it, and inspecting results in a fast, uninterrupted loop. Connections, schema browsing, and saved workspace state exist to support that loop, but the core value of the product is realized when the user can move from query to result without lag or friction.

The interface should feel like a lightweight IDE for database work: persistent workspace, stable sidebar, query tabs, and a main editor/result area. Even on first launch or when no databases are available, the app should open into the full workspace rather than redirecting users into a separate onboarding flow.

### Platform Strategy

aiodb-studio is a desktop-first application for macOS, Windows, and Linux, designed for mouse-and-keyboard use with a clear bias toward keyboard-first workflows. The product should support fast shortcut-driven interactions for query execution, tab movement, and navigation while still remaining fully usable with the mouse.

The application should behave as a local-first workspace. It should always open into the main IDE-style layout, even when no connections are configured or no databases are reachable. Empty and disconnected states should be handled inside the workspace through clean, embedded UI rather than separate setup screens.

### Effortless Interactions

The following interactions must feel immediate and low-friction in every session:

- launching the app into the main workspace quickly
- executing SQL with Cmd/Ctrl + Enter
- rendering results smoothly and predictably
- switching between query tabs without lag
- returning to prior work with restored tabs and workspace state
- resuming context through remembered sidebar expansion state and editor focus

Where possible, the product should reduce or remove extra clicks. Users should land back in a familiar working context with the editor ready, the workspace intact, and core navigation already in place.

### Critical Success Moments

The most important success moment in the product is the first successful query result. That is the point where the user validates that the tool is genuinely useful, fast, and worth returning to.

Other critical moments that support that success include:

- the app opening directly into a usable workspace
- the user understanding how to create or select a connection from inside that workspace
- the schema tree becoming visible and understandable quickly
- query execution feeling immediate rather than delayed
- result rendering remaining smooth enough that trust in the tool is reinforced rather than weakened

If the query-to-result loop feels slow, laggy, or visually unstable, the experience fails even if the rest of the UI is well designed.

### Experience Principles

- The query-to-result loop is the product's center of gravity and must dominate UX decisions.
- The workspace should always feel present, stable, and resume-ready rather than wizard-driven or modal-heavy.
- Keyboard-first interaction should be a first-class design principle, not a secondary enhancement.
- The interface should remove friction from common workflows through restoration, focus, and state memory rather than through excessive visible controls.
- Speed, smoothness, and visual calm should take priority over dense feature exposure in the MVP.

## Desired Emotional Response

### Primary Emotional Goals

The primary emotional goal of aiodb-studio is to make users feel calm, focused, and in control. The product should feel fast, predictable, and unobtrusive, allowing developers to concentrate on their work rather than on the tool itself.

A secondary emotional goal is confidence and trust. Users should feel that the product is reliable, behaves consistently, and does exactly what they expect without adding friction or surprise.

### Emotional Journey Mapping

On first use, the product should create an immediate sense of clarity and usability. Even before a connection is configured, the workspace should feel understandable and ready rather than empty or confusing.

During the core query-to-result loop, users should feel speed, control, and direct feedback. Successful execution should reinforce the sense that the tool is dependable and efficient.

After completing a task, users should feel clarity and accomplishment rather than relief. The ideal outcome is that the work felt simple enough that the tool itself faded into the background.

When returning to the app later, users should feel continuity and familiarity. The workspace should feel remembered, restored, and ready to continue.

When something goes wrong, the emotional goal is not reassurance through friendliness but trust through clarity. Errors should feel actionable, understandable, and recoverable rather than alarming or ambiguous.

### Micro-Emotions

The most important micro-emotions for aiodb-studio are:

- confidence instead of confusion
- trust instead of skepticism
- control instead of uncertainty
- satisfaction instead of frustration
- continuity instead of interruption
- clarity instead of noise

These states matter because the product serves repeated developer workflows where small moments of hesitation or friction quickly erode trust.

### Design Implications

If users should feel calm and focused, the interface must stay visually restrained, avoid clutter, and keep attention on the active task rather than on decorative UI.

If users should feel in control, actions and outcomes must be predictable. Keyboard shortcuts, tab behavior, schema navigation, and execution feedback should behave consistently and transparently.

If users should feel trust during failure states, errors must be clearly explained, actionable where possible, and visually composed to support recovery rather than anxiety.

If users should feel continuity when returning, the app should restore their prior workspace context in a way that feels stable and intentional.

Any delight in the product should be subtle and functional, expressed through smooth transitions, responsive interactions, and polished feedback rather than playful flourishes or expressive personality.

### Emotional Design Principles

- Design for calm competence rather than excitement or novelty.
- Build trust through predictability, clarity, and consistent feedback.
- Reduce cognitive noise so the user can stay focused on the database task.
- Make recovery feel straightforward and controlled rather than stressful.
- Use restraint as a product quality: smooth and polished, but never flashy or distracting.

## UX Pattern Analysis & Inspiration

### Inspiring Products Analysis

**DBeaver** is a strong reference for database information architecture. It represents database structure clearly through a hierarchical tree and supports multi-tab query workflows that match real developer behavior. Its strength is breadth and structural clarity, especially in the way it organizes connections, schemas, tables, and metadata.

For aiodb-studio, the valuable lesson from DBeaver is the usefulness of a strong sidebar hierarchy and a workspace that lets users move fluidly between structure and query tasks. The key warning is that this strength often comes packaged with clutter, excess panels, too many surfaced features, and a heavy overall experience.

**TablePlus** is a strong reference for product restraint. It demonstrates how a database client can feel fast, minimal, and approachable without overwhelming the user at first launch. Its interface is clean, focused, and optimized for quick common tasks.

For aiodb-studio, the valuable lesson from TablePlus is that minimalism, speed, and readability are not secondary polish but core UX differentiators. The warning is that minimalism can become shallowness if the product underserves advanced or repeat-use workflows, especially for keyboard-oriented users.

**VS Code** is a strong reference for workspace behavior. It provides an excellent model for a persistent IDE-style environment with sidebar navigation, tabbed workflows, keyboard-first interaction, and reliable session continuity. It feels stable, familiar, and optimized for repeated use.

For aiodb-studio, the valuable lesson from VS Code is the strength of a durable workspace model: a persistent layout, fast tab management, strong shortcuts, and resume-ready state. The warning is that the product should borrow the workspace feel without drifting into full IDE complexity, plugin architecture, or excessive extensibility in the MVP.

### Transferable UX Patterns

**Navigation Patterns**
- Hierarchical sidebar navigation from DBeaver is a strong fit for connection -> schema -> table exploration.
- Persistent sidebar + main workspace layout from VS Code aligns well with the intended desktop IDE-style experience.
- Embedded empty-state onboarding inside the workspace, inspired by TablePlus simplicity, supports first-use clarity without separate setup flows.

**Interaction Patterns**
- Multi-tab query workflows from DBeaver and VS Code map directly to how users iterate on SQL work.
- Keyboard-first execution and navigation patterns from VS Code support the product's developer-first interaction model.
- Fast, low-friction connection setup and lightweight interaction flow from TablePlus support the MVP's speed-first positioning.

**Visual Patterns**
- TablePlus demonstrates the value of visual restraint, reduced chrome, and readable data presentation.
- VS Code shows how dense productivity UI can still feel stable and familiar when hierarchy is disciplined.
- DBeaver reinforces the need for visible structural clarity, but not for exposing every available control at once.

### Anti-Patterns to Avoid

- DBeaver-style interface bloat: too many panes, menus, and surfaced features competing for attention.
- Heavy, sluggish interaction patterns that undermine trust in the core query-to-result loop.
- Minimalism that removes too much depth or slows expert workflows by under-supporting keyboard use.
- VS Code-style over-expansion into plugin ecosystems, extensibility layers, or full-IDE ambition during MVP.
- Any onboarding or setup flow that interrupts the workspace model instead of living inside it.
- Result-grid experiences that feel visually noisy, laggy, or overloaded with controls.

### Design Inspiration Strategy

**What to Adopt**
- Adopt DBeaver's strong hierarchical data navigation because it supports fast understanding of database structure.
- Adopt TablePlus-style interface restraint and interaction speed because they reinforce the product's core positioning.
- Adopt VS Code's persistent workspace, tab model, shortcut orientation, and session continuity because they align with repeat developer workflows.

**What to Adapt**
- Adapt DBeaver's navigation depth into a much lighter, calmer UI with fewer simultaneously visible controls.
- Adapt TablePlus minimalism so that it remains compatible with keyboard-first power usage and multi-tab workflows.
- Adapt VS Code's workspace model specifically for database work rather than general software development.

**What to Avoid**
- Avoid DBeaver's clutter and feature overload.
- Avoid TablePlus-style limitations that weaken expert or repeat workflows.
- Avoid VS Code-style ecosystem complexity, extension metaphors, and unnecessary IDE surface area in the MVP.

The design direction for aiodb-studio should therefore be: DBeaver's structure, TablePlus's calmness, and VS Code's workspace fluency, combined into a faster and more focused desktop database experience.

## Design System Foundation

### 1.1 Design System Choice

aiodb-studio should use a lightweight custom-themed design system built on the existing Tailwind CSS, Radix, and shadcn-style component foundation already present in the repository. This approach provides a strong balance between implementation speed, maintainability, and UX quality without introducing the weight or visual assumptions of larger component frameworks such as MUI or Ant Design.

The design system should be intentionally neutral, utilitarian, and desktop-dense. It should support a calm developer-tool experience rather than strong branding or expressive visual identity.

### Rationale for Selection

This design system approach fits the product because the goal is not maximum visual uniqueness, but a stable, maintainable, high-quality desktop experience that feels good over long sessions.

The existing frontend foundation already supports this direction:
- Tailwind enables fast composition and precise spacing control
- Radix primitives support accessible interaction patterns
- the current shadcn-style layer provides a flexible base without imposing heavyweight UI conventions

A lightweight custom-themed system is the best fit because:
- it keeps the product aligned with its lightweight positioning
- it avoids unnecessary dependency weight and visual bloat
- it supports compact desktop-density layouts from the beginning
- it allows product-specific components to be built for the areas that matter most

### Implementation Approach

The MVP should continue using the current Tailwind-based setup as the core UI foundation. Existing generic primitives such as inputs, buttons, fields, tooltips, and basic tables should remain the base layer for standard controls.

Product-specific components should then be built on top of that foundation for the workflows that define the product:
- data grid
- sidebar tree for connection -> schema -> table navigation
- query/editor workspace layout
- query tabs
- execution/status surfaces
- embedded empty states and recovery states

The design system should prioritize:
- compact spacing
- high readability
- restrained visual hierarchy
- keyboard-friendly affordances
- low visual noise

### Customization Strategy

Customization should focus on product fit rather than brand expression.

Key customization directions:
- use a neutral palette with subtle state colors for selection, focus, success, warning, and error
- use restrained typography optimized for readability and dense data display
- establish compact spacing tokens suitable for desktop productivity use
- define consistent patterns for panels, tabs, trees, editors, and grids
- keep motion subtle and functional, limited to smooth transitions and responsive feedback
- avoid decorative styling, oversized components, and spacious web-app defaults

The overall design system strategy should be: lightweight foundation, compact desktop density, neutral visual language, and custom components only where the product's core workflows demand them.

## 2. Core User Experience

### 2.1 Defining Experience

The defining experience of aiodb-studio is a friction-minimized query-to-result loop: write SQL, execute it, and inspect results immediately in the same stable workspace. The product should let developers query and explore databases faster and with less friction than traditional heavy database clients.

This is not a novel interaction model. It is an established developer workflow executed better: fewer steps, clearer context, faster visible feedback, smoother result rendering, and less UI clutter around the task that matters most.

### 2.2 User Mental Model

Users already come in with a strong expectation for how this should work. They expect to write a query, press Cmd/Ctrl + Enter, and see immediate feedback followed by results or errors in a clear, visible place.

Today, many users solve this through a mix of heavy desktop clients, terminal tools, and web-based admin UIs. That means they are used to compromises: switching tools, dealing with inconsistent interfaces, waiting through laggy rendering, and losing flow to poor context visibility.

Their mental model is direct and task-oriented:
- there is an active connection
- there is an active query tab
- execution should happen immediately
- feedback should appear where they are already looking
- results should appear in place, not hidden behind extra interaction

The biggest sources of confusion in this model are unclear connection context, hidden or delayed execution feedback, laggy result display, separate result surfaces, and loss of track of the active tab or query.

### 2.3 Success Criteria

The core experience succeeds when users feel that the product responds immediately and predictably to execution.

Success indicators include:
- pressing Cmd/Ctrl + Enter triggers execution instantly
- visible loading or execution feedback appears within roughly 100-300ms
- results render quickly and clearly in the main workspace
- errors are obvious, understandable, and anchored near the working area
- no unexpected UI jumps, modal interruptions, or hidden panels break the flow
- the user always understands which connection, tab, and query context is active

The user should come away feeling: this just works.

### 2.4 Novel UX Patterns

The core interaction should rely on established UX patterns that developers already understand.

The product should intentionally adopt familiar patterns such as:
- tab-based query workspaces
- keyboard shortcut execution
- persistent sidebar navigation
- inline or directly adjacent result and error surfaces
- stable active-context visibility

Innovation should happen through refinement rather than novelty:
- faster visible response
- lower visual clutter
- cleaner context cues
- better state persistence
- more dependable rendering behavior

The unique value of aiodb-studio is not a new interaction metaphor. It is a better execution of a familiar one.

### 2.5 Experience Mechanics

**1. Initiation**
The user opens the app into the persistent workspace, selects or confirms an active connection, and works inside an active query tab. The current connection and schema context remain visible throughout the flow.

**2. Interaction**
The user writes or edits SQL in the editor and executes it with Cmd/Ctrl + Enter or equivalent UI action. The editor remains the interaction center and should not lose focus unnecessarily.

**3. Feedback**
Execution feedback appears immediately. A visible loading or running state should appear quickly, even if full results take longer. The result panel should update or open automatically below the editor, without requiring extra clicks. If the query fails, the error should appear clearly near the editor or result area.

**4. Completion**
The user sees either results or an error in the same working context. Results should be readable, stable, and smoothly rendered. Errors should be actionable and easy to interpret. At completion, the user remains in control of the same workspace, ready to refine the query and run again.

This mechanic must preserve a continuous loop:
write -> execute -> inspect -> refine -> execute again

## Visual Design Foundation

### Color System

aiodb-studio should use a dark-first neutral color system designed for long-session usability, low visual fatigue, and strong task focus. The palette should feel professional, modern, technical, and restrained rather than branded or expressive.

The base palette should rely on layered dark neutrals for the workspace:
- a deep background for the application shell
- slightly lifted panel surfaces for sidebar, editor, and results
- clear but subtle border and divider tones
- restrained foreground contrast for text, labels, and metadata

Accent usage should be minimal and semantic rather than decorative. Color should primarily communicate state and interaction:
- focus and active selection
- active tab or active connection context
- success states
- warning states
- error states
- loading or running states where needed

The visual goal is a stable dark workspace with enough contrast to feel crisp, but without the harshness or saturation that causes fatigue over long sessions.

### Typography System

Typography should optimize for dense readability and technical clarity.

The UI text system should use a highly legible sans-serif font for interface controls, labels, status text, navigation items, and supporting metadata. It should read cleanly at compact desktop sizes and remain clear under dense layout conditions.

The editor and any query-specific surfaces should use a monospaced font optimized for code and SQL readability. Monospace should be used where alignment, syntax scanning, and textual precision matter, not across the entire UI.

The typographic hierarchy should remain restrained:
- clear but compact headings
- strong body readability
- smaller secondary text for metadata and structural labels
- consistent line-height choices that support dense layouts without crowding

The typography should support a calm and technical product character rather than a branded or editorial one.

### Spacing & Layout Foundation

The layout system should use a hybrid spacing model that leans toward a compact 4px-based scale. The product should feel desktop-dense from the start, with enough compression to support productivity while preserving clear hierarchy and separation.

Spacing principles:
- compact controls and panels by default
- slightly more breathing room around primary workspace boundaries
- strong alignment between sidebar, tabs, editor, and results
- minimal wasted space in navigation and data-heavy surfaces
- enough separation to avoid visual merging or ambiguity

The layout should reinforce the IDE-style workspace model:
- persistent left sidebar for connections and schema structure
- main workspace dedicated to tabs, editor, and results
- compact panel headers and clear section boundaries
- stable, predictable placement of context and feedback

The visual density should communicate productivity, not crampedness. Compactness should always remain readable and scannable.

### Accessibility Considerations

Accessibility should be treated as a core usability requirement, especially for long technical sessions.

Key requirements:
- strong contrast between foreground and background surfaces
- highly visible focus states for keyboard-first interaction
- clear selection states in tabs, trees, and result grids
- success, warning, and error indicators that are distinguishable without relying only on color
- readable text sizing and contrast for dense desktop layouts
- dark-mode color choices that reduce fatigue without sacrificing clarity

The interface should remain usable, clear, and trustworthy in prolonged use. Visual restraint must not come at the expense of discoverability, focus visibility, or error comprehension.

## Design Direction Decision

### Design Directions Explored

The design exploration considered six directions that varied in layout balance, interaction emphasis, density, and workspace character. Across those options, three directions emerged as the strongest fit for the product goals:

- Direction 1: Balanced Workbench
- Direction 2: Focus Mode Studio
- Direction 6: Resume-Ready Workspace

These three directions best aligned with the desired UX qualities of calmness, clarity, keyboard-first flow, and a strong query-to-result experience inside a persistent IDE-style shell.

### Chosen Direction

The chosen direction for aiodb-studio is a combination of Direction 1, Direction 2, and Direction 6.

This means the product should use:
- the balanced structural layout of Direction 1
- the query-first emphasis and reduced chrome of Direction 2
- the continuity and restored-workspace character of Direction 6

The resulting UX direction is a stable desktop workspace where schema navigation, query editing, and results coexist clearly, but where the active SQL task remains the visual and interaction center of gravity.

### Design Rationale

This combined direction works because it matches the product's core UX priorities without drifting into either clutter or oversimplification.

Direction 1 provides the strongest base layout for the MVP because it keeps the information architecture readable and grounded. It supports the DBeaver-inspired need for structural clarity without reproducing heavy-client complexity.

Direction 2 sharpens that layout by ensuring the editor and execution loop remain central. This aligns directly with the product's defining experience: write SQL, execute, inspect results, refine, and repeat.

Direction 6 adds the continuity layer that makes the app feel like a real developer workspace instead of a disposable query tool. Restored tabs, remembered context, and resume-ready state reinforce trust, familiarity, and repeat use.

Together, this direction supports the intended emotional response:
- calm rather than busy
- focused rather than noisy
- in control rather than uncertain
- continuous rather than interruptive

### Implementation Approach

Implementation should begin from a balanced IDE-style shell with a persistent left sidebar and a main workspace containing query tabs, editor, results, and status feedback.

Within that shell:
- visual emphasis should favor the editor and result loop over decorative chrome
- the sidebar should remain visible and useful, but not dominate the layout
- tabs, active connection context, and schema context should remain persistently visible
- workspace restoration should be treated as a first-class behavior, not a later enhancement
- the query result area should feel integrated into the same workspace rather than like a separate view or hidden output surface

In practical terms, the product should feel like a compact, dark, developer-native workspace that remembers where the user was, keeps the current task obvious, and makes query execution feel immediate and dependable.

## User Journey Flows

### First-Use Connection Setup Inside Workspace

This journey defines how a new user reaches first value without being sent into a separate onboarding product. The application opens directly into the full IDE-style workspace, but the sidebar and main area present a clean empty state that makes connection creation the obvious first action.

The user should immediately understand:
- there are no saved connections yet
- the workspace is ready
- the next step is to create a real connection
- success leads directly into browsing and querying rather than into more setup

```mermaid
flowchart TD
    A[Launch app] --> B[Full workspace opens]
    B --> C{Any saved connections?}
    C -->|No| D[Empty state shown in sidebar and workspace]
    D --> E[User selects Create Connection]
    E --> F[Connection form opens in workspace context]
    F --> G[User enters DB type and credentials]
    G --> H[Test Connection]
    H --> I{Connection valid?}
    I -->|Yes| J[Save connection]
    J --> K[Sidebar tree populates]
    K --> L[Query tab ready]
    L --> M[User begins browsing or querying]
    I -->|No| N[Inline error with Edit Connection / Retry / Copy Error]
    N --> F
```

Key UX decisions:
- onboarding lives inside the workspace, not in a wizard
- no demo/sample data for MVP
- connection success should immediately unlock the real product experience
- connection errors should be actionable and recoverable in place

### Open Connection -> Browse Schema -> Run Query -> Inspect Result

This is the primary product journey and the most important interaction flow in the MVP. It combines the DBeaver-like structure model with a tighter, calmer query-to-result experience.

The journey should feel like one continuous workspace loop:
- open or confirm active connection
- browse schema tree
- click a table and see an automatic preview
- write or refine SQL
- execute with Cmd/Ctrl + Enter
- inspect results directly below the editor
- iterate again without losing context

```mermaid
flowchart TD
    A[Open app or select saved connection] --> B[Workspace loads with active connection]
    B --> C[Browse schema tree]
    C --> D[Click table]
    D --> E[Auto-open table preview with limited rows]
    E --> F[Open or focus query tab]
    F --> G[Write or modify SQL]
    G --> H[Press Cmd/Ctrl + Enter]
    H --> I[Immediate execution feedback shown]
    I --> J{Query succeeds?}
    J -->|Yes| K[Results update below editor in same tab]
    K --> L[User inspects rows and columns]
    L --> M[Refine query and run again]
    M --> H
    J -->|No| N[Inline query error shown near editor/results]
    N --> O[Retry / Copy Error / Edit query]
    O --> G
```

Key UX decisions:
- clicking a table should auto-open a preview with limited rows
- results belong below the editor in the same tab for MVP
- feedback must appear immediately even if full results take longer
- no hidden result panels or separate mental context for errors
- the user must always see active connection and query context

### Return to App -> Restored Workspace -> Continue Querying

This journey defines continuity as a product quality. Returning users should not feel like they are starting over; they should feel like the workspace has been holding their place.

The product should restore the last workspace automatically unless restoration fails or the previous context is no longer valid.

```mermaid
flowchart TD
    A[Launch app again] --> B[Workspace restores automatically]
    B --> C[Restore tabs, sidebar state, last active context]
    C --> D{Restoration valid?}
    D -->|Yes| E[Editor focused in last active tab]
    E --> F[Last connection and schema context visible]
    F --> G[User resumes query work immediately]
    D -->|No| H[Prompt user that restore failed or context is stale]
    H --> I[Choose retry, reconnect, or continue with partial restore]
    I --> J[Workspace remains usable]
    J --> G
```

Key UX decisions:
- restoration should be automatic by default
- users should not have to rebuild tabs and context manually
- failure to restore should produce a focused prompt, not a broken workspace
- continuity should reinforce trust and familiarity

### Journey Patterns

Common patterns across these journeys should be standardized:

**Navigation Patterns**
- persistent left sidebar for connection and schema context
- active tab always visible
- editor and results remain in one stable workspace

**Decision Patterns**
- actions should happen in place whenever possible
- users should not need modal-heavy branching for common tasks
- clear context should reduce avoidable decisions

**Feedback Patterns**
- immediate visible loading state after execution
- inline recoverable errors with Retry / Copy Error / Edit Connection where relevant
- stable success feedback through updated results rather than celebratory UI

### Flow Optimization Principles

- Keep users inside the workspace at all times for core MVP flows.
- Prefer immediate visible outcomes over multi-step confirmation flows.
- Reveal real data quickly: table click should preview, query run should show feedback fast.
- Preserve context aggressively across execution, errors, and app relaunch.
- Design recovery as part of the primary flow, not as an exception path.
- Avoid designing advanced connection management, NoSQL workflows, or AI-assisted flows deeply at this stage.

## Component Strategy

### Design System Components

The existing Tailwind + Radix + shadcn-style foundation should provide the standard building blocks for aiodb-studio's MVP UI. These foundation components cover the generic interaction layer and should be reused rather than replaced:

- buttons
- inputs
- labels and field wrappers
- selects and textareas
- tooltips
- separators
- context menu primitives
- toaster / transient feedback
- base table primitives
- provider-level shell and theme infrastructure

These components are sufficient for standard controls, forms, and utility interactions, but they do not cover the product-defining surfaces of a desktop database client.

### Custom Components

### ConnectionSchemaTree

**Purpose:** Display saved connections and browsable database structure in a persistent sidebar.

**Usage:** Used as the primary structural navigation surface for connection -> schema -> table exploration.

**Anatomy:** Connection nodes, schema nodes, object rows, expansion controls, active selection state, inline empty state.

**States:**
- empty
- loading
- expanded
- collapsed
- active selection
- keyboard-focused
- error/loading failure
- disconnected/stale

**Variants:**
- empty workspace tree
- populated tree
- restored tree state

**Accessibility:** Keyboard navigation must support up/down movement and expand/collapse behavior. Active selection and focus states must be visually distinct.

**Content Guidelines:** Labels should prioritize database object names and avoid metadata overload in MVP.

**Interaction Behavior:** Supports expand/collapse, single-click table preview, basic context menu actions (`Open`, `Refresh`, `Copy Name`), and basic keyboard navigation. Drag and drop is explicitly out of scope for MVP.

### QueryWorkspaceShell

**Purpose:** Define the main workspace layout that holds sidebar, tabs, editor, results, and status surfaces.

**Usage:** This is the structural frame of the product experience.

**Anatomy:** Persistent sidebar region, tab strip, editor region, result region, inline feedback surface, persistent status bar.

**States:**
- empty workspace
- connected workspace
- restored workspace
- execution in progress
- partial failure / stale restore

**Variants:**
- first-use empty state
- active connection state
- restored session state

**Accessibility:** Must preserve logical keyboard order and clear focus visibility between tree, tabs, editor, and results.

**Interaction Behavior:** Maintains a stable layout with minimal shifting during execution and restoration.

### QueryTabs

**Purpose:** Represent multiple active query contexts and preserve iteration flow.

**Usage:** Allows users to move between query tasks without losing editor state.

**Anatomy:** Tab label, active indicator, dirty/unsaved indicator, close affordance.

**States:**
- active
- inactive
- dirty
- restored
- hover/focus

**Variants:**
- regular query tab
- restored tab
- unsaved new tab

**Accessibility:** Keyboard-accessible tab switching and clear active state are required.

**Interaction Behavior:** Tabs should preserve query text and support unsaved/dirty indicators in MVP.

### SqlEditorIntegration

**Purpose:** Provide the core SQL authoring surface.

**Usage:** Main interaction center for writing, editing, and executing SQL.

**Anatomy:** Monaco-backed editor region, active connection context, execution shortcut affordance, optional inline status markers.

**States:**
- idle
- focused
- executing
- error-present
- restored

**Variants:**
- new query
- existing query
- restored query

**Accessibility:** Keyboard-first usage is essential. Focus visibility and shortcut discoverability must be preserved.

**Interaction Behavior:** Supports Cmd/Ctrl + Enter execution, retains focus after execution, and works as the center of the query-to-result loop.

### ResultGrid

**Purpose:** Display query results in a readable, performant, developer-oriented grid.

**Usage:** Appears below the editor in the same tab as the executed query.

**Anatomy:** Header row, data rows, row selection, cell values, status metadata, empty-result state.

**States:**
- loading
- populated
- empty result
- partial render / virtualized
- error fallback

**Variants:**
- table preview
- query result
- restored last result snapshot if supported later

**Accessibility:** Clear row and cell focus/selection states are required. Keyboard traversal can remain basic in MVP if visual focus states are strong.

**Interaction Behavior:** Supports column resize, copy cell/row, row selection, basic null/type formatting, and virtualization. Sorting is optional and can be deferred.

### ExecutionAndErrorStatusSurfaces

**Purpose:** Communicate execution progress, success, and failure clearly without breaking workflow.

**Usage:** Split across inline result-area status and a lightweight persistent status bar.

**Anatomy:** Inline execution banner or metadata strip, error message body, recovery actions, status bar summary.

**States:**
- idle
- running
- success
- warning
- error
- retry available

**Variants:**
- connection error state
- query error state
- successful execution feedback

**Accessibility:** Error and status messaging must be readable, distinguishable, and not rely on color alone.

**Interaction Behavior:** Inline surfaces should expose `Retry`, `Copy Error`, and where relevant `Edit Connection`. The status bar should provide lightweight global awareness without competing with the main task.

### EmptyAndRestoreStateSurfaces

**Purpose:** Support first-use onboarding and returning-session continuity inside the workspace.

**Usage:** Shown when there are no connections, no active results, or a restored session is being resumed or partially recovered.

**Anatomy:** Empty-state messaging, primary action, supporting explanation, restore-state summary, recovery prompt if restore fails.

**States:**
- first-use empty
- no active connection
- restored successfully
- restore failed
- partial restore

**Interaction Behavior:** Must keep users inside the workspace and direct them toward the next valid action.

### ConnectionFormDialog

**Purpose:** Create and edit database connections with minimal layout disruption.

**Usage:** Modal dialog for connection creation and editing in MVP.

**Anatomy:** DB type selector, credential fields, advanced fields as needed, test action, save action, inline validation/error messaging.

**States:**
- create
- edit
- testing
- valid
- invalid
- saving

**Variants:**
- create connection
- edit connection

**Accessibility:** Form labels, validation messages, keyboard submission, and focus trapping are required.

**Interaction Behavior:** Supports create/edit flows, test connection, inline validation, and recovery from connection errors.

### Component Implementation Strategy

The component strategy should follow a layered approach:

**Foundation Components**
Use the existing design-system primitives for standard controls, form structure, menus, and utility feedback.

**Custom Components**
Build product-specific components only where the MVP requires domain-specific structure or interaction:
- connection/schema tree
- workspace shell
- query tabs
- SQL editor integration
- result grid
- execution/error status surfaces
- empty/restore states
- connection form dialog

All custom components should inherit the established visual tokens:
- dark-first neutral palette
- compact 4px-leaning spacing
- restrained typography
- strong focus/selection visibility
- minimal visual noise

### Implementation Roadmap

**Phase 1 - Core Components**
These are required for the core MVP workflows:
- ConnectionSchemaTree
- QueryWorkspaceShell
- QueryTabs
- SqlEditorIntegration
- ResultGrid
- ExecutionAndErrorStatusSurfaces
- EmptyAndRestoreStateSurfaces
- ConnectionFormDialog

**Phase 2 - Supporting Components**
These can be deferred until the core SQL loop is solid:
- advanced context menus
- connection grouping / environment management
- saved query management UI
- multi-result-set handling improvements

**Phase 3 - Enhancement Components**
These are explicitly outside MVP:
- schema tree drag and drop
- advanced grid features such as sorting UI, filtering UI, and column pinning
- AI-related UI
- advanced connection-management surfaces beyond basic modal flows

## UX Consistency Patterns

### Button Hierarchy

Button hierarchy in aiodb-studio should be context-sensitive rather than globally rigid.

**When to Use**
- In dialogs, the primary action should be right-aligned and clearly emphasized.
- In workspace surfaces, the primary action should appear inline near the relevant task area.
- Secondary and tertiary actions should remain visually present but clearly subordinate.

**Visual Design**
- Primary actions should use the strongest contrast and clearest emphasis within the local surface.
- Secondary actions should be visible but quieter.
- Destructive actions should be clearly distinguishable and never styled as primary by default.

**Behavior**
- Editor surface: `Run Query` is the primary action.
- Empty workspace state: `Create Connection` is the primary action.
- Connection flows: `Test Connection` or `Connect` is the primary action depending on step.
- Dialog actions should follow a predictable ordering with the primary action on the right.

**Accessibility**
- Primary actions must be clearly identifiable through contrast, focus state, and position.
- Button labels should use direct verbs and avoid ambiguity.

### Feedback Patterns

Feedback should match the emotional and productivity goals of the product: subtle for success, explicit for problems, immediate for execution.

**When to Use**
- Use quiet success feedback for expected successful outcomes.
- Use visible inline feedback for execution progress.
- Use explicit anchored error feedback for failures that require user action.

**Visual Design**
- Success should feel calm and low-noise: small inline confirmation, lightweight status update, or subtle toast.
- Errors should feel clear and actionable: visible near the affected surface, with stronger contrast and direct language.
- Loading states should be lightweight and informative, not theatrical.

**Behavior**
- Query execution should show immediate running feedback near results.
- Query success should usually resolve into updated results rather than prominent celebration.
- Connection and query errors should expose recovery actions such as `Retry`, `Copy Error`, and where relevant `Edit Connection`.
- Status bar feedback can reinforce global state, but inline surfaces remain primary.

**Accessibility**
- Success, warning, and error states must not rely on color alone.
- Feedback should remain readable and discoverable under dense layouts.

### Form Patterns

Forms should support quick completion and clear recovery without adding unnecessary friction.

**When to Use**
- Use modal forms for create/edit connection flows in MVP.
- Keep field groups compact, readable, and task-oriented.

**Visual Design**
- Use clear labels and compact spacing.
- Error messages should appear inline at the field or form level as appropriate.
- Supporting help text should be concise and only shown where it materially reduces ambiguity.

**Behavior**
- Use a hybrid validation model:
  - inline validation for required fields and obvious format issues
  - full validation on submit or `Test Connection`
- Keep the primary action clear and right-aligned in dialogs.
- Preserve entered values when validation fails.
- Avoid forcing users to reopen or restart forms after recoverable errors.

**Accessibility**
- Labels, validation messages, and keyboard navigation must be complete and predictable.
- Focus should move intelligently to the first actionable error when submission fails.

### Navigation Patterns

Navigation should reinforce orientation and continuity rather than simply expose structure.

**When to Use**
- Use the sidebar for persistent structure and object navigation.
- Use query tabs for task switching.
- Use editor headers and optional status bar surfaces to reinforce active context.

**Visual Design**
- Active context should be visually clear but not noisy.
- Selection, focus, and open state should be distinguishable in the tree and tab system.
- The layout should preserve stable regions for tree, tabs, editor, and results.

**Behavior**
- Active connection and schema context should be visible in multiple places:
  - sidebar selection
  - tab or editor header
  - optional status bar
- Table click should preview immediately.
- Tab switching should preserve local query state and feel instantaneous.
- Navigation should avoid hidden context and reduce the chance of users losing track of where they are working.

**Accessibility**
- Tree and tab navigation must support keyboard access and visible focus.
- Multi-surface context cues should support clarity, not duplication for its own sake.

### Additional Patterns

**Empty States**
- Empty states should be instructional but minimal.
- Each empty state should explain the current absence in one short sentence and present one clear primary action.
- Example: no saved connections -> explain briefly -> offer `Create Connection`.

**Loading States**
- Loading states should be lightweight and non-blocking unless blocking is genuinely necessary.
- Execution loading should appear immediately near the relevant surface.
- Loading indicators should communicate that the system is working without overwhelming the workspace.

**Custom Pattern Rules**
- Keep the primary action local to the surface where the user is already working.
- Prefer inline recovery over redirecting users into separate flows.
- Keep context visible in more than one place whenever losing context would create real confusion.
- Use minimal language and minimal chrome, but never at the expense of clarity.

## Responsive Design & Accessibility

### Responsive Strategy

aiodb-studio should use a desktop-first responsive strategy focused on the form factors that matter for the MVP:
- laptop
- large desktop monitor
- small desktop window

Tablet is not a priority for the MVP and should not drive layout decisions.

The core rule for responsive behavior is to protect the query-to-result workflow above all else. As the window narrows:
- secondary metadata should hide first
- the sidebar should narrow second
- tabs may compress as needed
- the editor and result region should be preserved as much as possible

The product should remain a stable IDE-style workspace across supported desktop sizes rather than transforming into a radically different navigation model.

Resizable split panels should be supported in MVP for:
- sidebar vs. main workspace
- editor vs. result panel

This reinforces the product's workspace character and allows users to adapt density to their task.

### Breakpoint Strategy

The product should use desktop-oriented breakpoints rather than generic mobile-first breakpoints.

Priority layout modes:
- large desktop workspace
- standard laptop workspace
- constrained desktop window

A minimum usable window size should be explicitly defined. Below that threshold, the application does not need to continue optimizing the layout aggressively. Instead, it can preserve usability expectations by enforcing the minimum viable workspace rather than collapsing into a compromised interface.

Breakpoint behavior should focus on:
- reducing non-essential metadata
- compressing tab presentation
- narrowing the sidebar
- preserving query editing and results visibility

### Accessibility Strategy

aiodb-studio should target WCAG AA for the desktop UI.

Accessibility support in MVP should prioritize the workflows that matter most:
- main navigation
- schema tree navigation
- query tab switching
- SQL execution flow
- result inspection essentials

Full keyboard accessibility for every secondary workflow can come later, but the core developer flow must be meaningfully completable without a mouse from the start.

The interface should include explicit focus outlines even in the dark UI. Focus styling should be clearly visible, restrained, and consistent across tree items, tabs, form controls, buttons, and grid interactions.

Accessibility requirements specific to this product include:
- strong row selection visibility
- clear distinction between column headers and row data
- non-color status indicators for success, error, and loading
- clear active-tab and active-connection indicators
- readable dense tables without sacrificing contrast
- visible keyboard focus within code/data-heavy surfaces

### Testing Strategy

Testing should prioritize the desktop realities of the product rather than generic mobile QA.

Core testing priorities:
- keyboard-only navigation through the main query workflow
- screen reader basics for major surfaces and controls
- contrast validation across dark-mode UI states
- high-density window resizing and narrow desktop-window behavior
- long-session visual-fatigue review
- focus visibility across dense interactive surfaces

Testing should confirm that:
- users can navigate primary workflows without losing context
- dense tables remain readable
- selection and active states are always distinguishable
- status feedback is understandable without relying on color only

### Implementation Guidelines

Responsive and accessibility implementation should follow these rules:

- design desktop-first around the persistent workspace model
- preserve the editor and result region before sacrificing core task surfaces
- support resizable split panels for key workspace boundaries
- define and enforce a minimum usable window size
- implement explicit focus outlines across all major interactive elements
- ensure active context is visible in multiple places where appropriate
- use semantic structure and ARIA support for forms, tree navigation, tabs, dialogs, and status messaging
- avoid relying only on color to communicate execution state, selection, or errors
- validate dense UI choices against readability, contrast, and focus clarity rather than aesthetics alone

The product should feel compact and efficient without becoming visually ambiguous or inaccessible under dense desktop conditions.
