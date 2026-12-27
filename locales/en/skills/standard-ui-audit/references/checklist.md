# UI audit checklist

## Establish expectations

1. Start with the current request, scope, and explicit exceptions. Inspect project instructions, acceptance cases, designs, component documentation, and approved examples. Confirm which theme, dimensions, component versions, and local overrides are loaded. Record the source and applicability of each expectation. Where width, shape, or layout is unspecified, assess legibility, usability, and consistency. Present aesthetic preferences as suggestions.
2. If the project uses `standard-design` or `standard-testing` and they are available, consult relevant guidance as needed. This checklist works independently. Respect design choices in the current request and avoid importing another application's visual style.
3. Identify the target build. For a focused check, record the entry point and a version identifier that distinguishes the change. For full acceptance, verify the executable actually loaded by the launcher, host, background processes, runtimes, pages, and external resources. Include artifact fingerprints for uncommitted changes. Reconfirm the build and collect fresh evidence for affected cases after code, configuration, or asset changes.

## Inventory the scope

- Map routes, menus, shortcuts, deep links, and observed navigation. Visit each entry point and reconcile visible regions, drawers, dialogs, submenus, off-screen content, and conditional actions. Record anything unreachable due to permissions, data, or environment.
- List components by page and region, including control variants and interactive targets. Trace shared components and styles to callers, including visually similar buttons with different semantics. For an exhaustive audit, visit every in-scope page and exercise each component's applicable states. Sample repeated identical records only where scope permits. Explain the sample and any omissions.
- Assign each case a unique ID, page and entry point, component, starting state, verification method, action, and expected result. Reproduce the user's concern first, then check other exposures to the same cause. Add newly discovered entry points to the plan. Keep unfinished cases in the coverage total.

## Exercise the interface

Select cases based on supported interactions and task risk. Exercise every state and combination the user specified.

| Target | Actions | Observations |
| --- | --- | --- |
| Pages and containers | Switch sections at minimum, typical, and wide sizes. Cross actual content limits and breakpoints. Alternate short content and long lists | Measure both edges of the workspace and scroll container. Then measure both visible edges of each aligned heading, navigation row, panel, action region, and footer. Account for intended padding, scrollbar occupancy, and specified tolerance. Check the source of empty space, access to the last item, and shifts when scrollbars appear |
| Buttons, tabs, and segmented controls | Record the default. Select A, hover B, then hover A. Press B, drag outside, release, then activate B normally. Check disabled behavior | Compare rendered fill at all four corners, selection indicator, text and icon positions, borders, frames, and hit areas. Selection remains distinct from hover. Pressing preserves layout. Exit clears transient feedback. Disabled controls do not act |
| Keyboard and accessibility | Enter and leave with Tab and Shift+Tab from the first interaction. Exercise arrows, Home, End, Enter, Space, and Escape as applicable. Return to pointer input | Inspect actual focus, visible focus rings, accessible names, and selection. For tabs, verify a single tab stop, focus movement, activation mode, and matching panels. For mode buttons, verify pressed semantics. Check focus return after closing overlays |
| Menus, forms, and dialogs | Open controls near window edges, scroll and select long values, type, clear, undo, cancel, trigger validation or a failed save, then retry | Check visibility and reachability of triggers, selected values, and actions. Inspect occlusion, focus containment, scroll ownership, draft retention, and error recovery. Use supported segment-level input on segmented fields |
| Data and dynamic states | With isolated data, exercise loading, empty, partial, forbidden, error, retry, and success states. Cover rapid switching, duplicate submission, cancellation, and reopening as applicable | Reconcile visible values, counts, order, persistence, and actual state. Each action has only the intended effects. Observe continuously during and after input and state the sampling interval and limitations |
| Environment and host | Vary supported themes, text size, languages, DPI, reduced motion, and touch. Check windows, title bar, taskbar, tray, exit, and restore | Distinguish CSS pixels, logical units, screenshot pixels, and physical DPI. Confirm URL, window identity, foreground state, and accessibility tree. Verify Web and native surfaces separately. Host changes also require data location, preference, single-instance, and maintenance handoff checks |

Trigger behavior with supported pointer, keyboard, or touch input. Move the pointer into and out of the hit area and inspect the transition. Restore the starting conditions after diagnostic changes to theme, viewport, focus, or input mode. For identity mismatches, uncertain outcomes, or possible system prompts, pause under [desktop coordination](coordination.md). DOM mutations, dispatched events, and selector matches alone cannot establish successful interaction.

## Record and retest

Link the actual build, environment, verification method, observed result, verdict, and evidence to each case ID. Use reviewed screenshots, measurements, input traces, state records, or identifiable observations in the session. Record functionality, geometry, visuals, and input separately. Verify referenced files are accessible. Keep sensitive material in authorized private locations.

Pass an observed match and fail a confirmed deviation. Mark missing prerequisites as blocked and unexecuted cases as untested. Explain exclusions as inapplicable. Include failures, blocks, untested cases, and exclusions in coverage summaries. Reaching a page does not establish component state coverage.

Retain the failure and link the retest to the same ID. Replay the actions from the same starting state on the target build and related entry points. For new automation, verify an isolated counterexample fails for the intended reason, then verify the expected result. For example, narrow one block in a column that requires aligned edges while keeping the page free of horizontal overflow. Verify the check identifies the misaligned edge. Confirm that standalone and combined entry points reach the target, execute the case, and propagate failures.
