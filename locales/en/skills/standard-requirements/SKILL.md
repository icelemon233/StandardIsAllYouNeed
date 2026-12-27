---
name: standard-requirements
description: "Use to clarify software requirements, define change boundaries, resolve conflicting expectations, or write testable acceptance criteria for features, ambiguous defects, and performance goals."
---

# Requirements and acceptance criteria

Start with the task the user needs to complete. Establish expected behavior from the current request and project conventions. Reuse existing criteria for well-defined small changes.

## Establish scope

- Identify the actor, entry point, starting state, and observable outcome. Compare the request with existing flows, interfaces, tests, or examples. Distinguish explicit requests, project constraints, and assumptions. When they conflict, follow the current user request and explain the impact on users and data.
- For a defect, establish the trigger, actual behavior, and expected difference. Screenshots show where to look. Verify cause and reach separately. Determine whether other entry points share the business rule that should change.
- Ask only about decisions that affect delivery and cannot be resolved from available evidence, such as who can see shared content or whether deletion is recoverable. Use project conventions for reversible details. State assumptions that affect the outcome and keep independent work moving while a decision is pending.

## Make the criteria testable

- Connect each relevant starting condition and action to an observable result. For persistent changes, describe what survives a refresh or restart. For collaboration, cover what the initiator and recipient each see.
- Choose boundaries that change the expected outcome, such as denied permissions, repeated submissions, concurrent edits, lost connectivity, or cancellation. Specify what survives failure, when retry is safe, and how to tell whether the action took effect.
- For goals like “faster” or “clearer,” identify the comparison. Specify the workload, environment, timing boundaries, and baseline for performance. Identify the target window, controls, and observable behavior for UI work. Where no threshold is agreed, describe how to measure the result and label any proposed targets.

For example, a batch rename preview shows a name collision. An all-or-nothing operation should leave every name intact on confirmation and identify the conflict. A partial-success operation should show which items changed and retry only unfinished items. Check the project's batch policy before asking the user to choose.

## Hand off

The criteria are ready when an implementer can choose a solution and a reviewer can independently judge the result. Summarize scope, key scenarios, behavior to preserve, and open decisions that matter. For a requirements-only request, deliver those conclusions. When implementation is requested and decisions are clear, continue without requiring a separate document or another round of approval.
