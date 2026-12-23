# AGENTS.md

## Current objective

Frontend styling and UI/UX redesign.

## Working rules

- Preserve existing functionality, business logic, authentication, APIs, database, and Socket.IO implementation.
- Prefer CSS-only changes. Obtain approval before modifying JSX structure.
- Do not add features, dependencies, or architectural changes without approval.
- Use reusable CSS variables and consistent styling conventions.
- Prioritize accessibility, responsiveness, performance, and maintainability.
- Avoid overengineering and unnecessary abstractions; implement only approved scope.
- Validate changes and update `PROGRESS.md` after each task.
- Keep responses concise; avoid unnecessary explanations, reports, and repeated context.

## UI/UX Redesign — Strict Code Preservation

During UI/UX and CSS-related tasks, treat all existing application logic as read-only.

### Allowed changes

- Create, modify and organize CSS files.
- Add or update className attributes and styling-related imports.
- Add purely presentational wrappers, icons, SVGs and decorative elements.
- Add accessibility attributes and visual-only animations.
- Make minimal presentational JSX changes necessary to achieve the approved design.

### Prohibited changes

- Modifying existing business logic, functions or event handlers.
- Changing state, hooks, effects or conditional rendering logic.
- Modifying API calls, authentication, Socket.IO or data flow.
- Changing routes, validation rules or database schemas.
- Removing, replacing or altering existing functionality.
- Performing unrelated refactoring or fixing unrelated code issues.

Preserve all existing functional code, even if you identify opportunities for improvement.

If a design requirement cannot be achieved without modifying application logic, stop work on that requirement, explain the limitation briefly and request explicit approval.

Before completing any UI task, review the diff to ensure every change is strictly presentation-related and existing functionality remains intact.

This rule applies to all future UI/UX redesign tasks unless explicitly overridden by the user.
