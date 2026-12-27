---
name: standard-ui-audit
description: "Use for requested hands-on UI audits, page and component coverage, interaction regression, or delivery acceptance. Supports independent review by two models and authorized fixes with retests. Routine development checks and skill maintenance do not trigger an audit."
---

# UI audit

Inspect and report by default. When the user has authorized fixes, make and retest them within scope. Preserve the user's work. Replacing a daily installation, changing real data or global settings, and publishing each require appropriate authorization.

## Scope

Identify the application, delivery format, actual entry point, behavior of interest, and target build. Use the [checklist](references/checklist.md) to determine project rules, coverage, and acceptance criteria. Respect the requested scope, model constraints, and budget.

- **Focused check**. Reproduce the reported issue. Cover directly affected states, shared implementations, and related entry points.
- **Standard audit**. Use this for general UI inspection. Walk through the specified pages, controls, key flows, failure recovery, and adjacent regressions. For exhaustive coverage, reconcile the page and component inventory with actual entry points.
- **Independent acceptance**. For explicit requests for two models, two independent reviewers, or full delivery acceptance, read the [independent review procedure](references/independent.md) first. An assigned reviewer performs only their stage and does not spawn more reviewers. Disclose missing prerequisites and continue feasible authorized work.

## Execution and retesting

1. Prepare isolated, resettable cases. Read [desktop coordination](references/coordination.md) before touching the desktop. Use one operator at a time on each desktop. Register each call, settle it after confirmed return, and release before handoff. This covers window enumeration, page opening, screenshots, automated UI tests, and commands that open graphical windows.
2. Once in control, verify the window or page, loaded version, and starting state. Trigger each state with supported user input and record visible results and evidence. Pause and verify uncertain outcomes before resubmitting. When usable UI tools are unavailable, separate static findings from gaps in UI verification.
3. Release the desktop before analysis or repair. Group defects by cause and retain the record for each entry point. After shared changes, rebuild affected artifacts, reacquire for the actual build, and replay failing and related cases. Apply desktop coordination to any build step that opens windows.
4. Investigate repeated failures before retrying. Continue with new evidence or a different repair approach. Record limitations and residual risk when budget, permissions, or verification capabilities run out. Before completion, cancellation, or handoff, account for in-flight calls and release or report a block according to the actual state.

## Report

For focused checks, notes in the conversation can suffice. To reconcile planned and observed coverage, use the [report format](references/report.md) and optional [coverage checker](scripts/audit-report.mjs).

Summarize coverage by page and component, material risks, and retest results. Separate observed defects, static concerns, and design choices. Explain blocked and untested cases individually. Pass only cases with evidence of expected behavior on the target build. Independent acceptance also requires both first-pass records and the second reviewer's hands-on verification of the final build.
