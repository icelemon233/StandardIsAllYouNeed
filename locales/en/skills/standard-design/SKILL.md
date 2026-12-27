---
name: standard-design
description: "Design or adjust application screens, controls, themes, responsive layouts, and interactions in the target project's design system. Covers native, web, and hybrid interfaces."
---

# Interface design

Identify the real entry point, design tokens, shared components, runtime overrides, and existing acceptance cases. Resolve conflicts in order of user request, project conventions, project configuration, personal defaults, and general principles. To resolve local preferences, use `standard-preferences` when available or inspect the project configuration and its consumers directly.

- Read [shared UI](references/ui.md). Organize information and actions around the user's task. Avoid unnecessary secondary labels and descriptions. Let the layout do the explaining.
- For browsers, Electron, WebViews, or multiple renderers, also read the [Web guidance](references/web.md). Distinguish host client area, scroll container, content column, and control width.
- Identify affected controls and relevant default, selected, hover, pressed, focus, disabled, loading, and error states. Check combinations, recovery, and accessible names for the supported inputs. Respect platform and project behavior.

Design work delivers layout, key states, and reproducible acceptance conditions. For implementation work, change the shared source where appropriate, check affected entry points, and identify tested themes, sizes, and inputs.
