---
name: standard-testing
description: "Design and run functional, data, performance, and build checks. Reproduce defects, close gaps, and assess which claims the available evidence supports."
---

# Testing and regression

Read [verification guidance](references/verification.md). Select tests from acceptance criteria and affected callers. Identify the target version, actual entry, environment, and initial state.

- Tie each key behavior to an observable expectation. Choose high-risk combinations of limits, permissions, failure, cancellation, repetition, and recovery. Protect real data with isolated fixtures.
- Run project checks and confirm which cases executed, counts, skips, and exit status. For a gap, demonstrate that the assertion rejects a failing example, then verify the target build.
- Use `standard-ui-audit` when appropriate for interactive acceptance. Separate renderer, native host, and physical-device coverage. Limit UI automation claims to the conditions actually asserted.
- For failures give a minimal reproduction, expectation, observation, and evidence. Rerun affected cases when the candidate changes. State remaining gaps. Verification alone grants no permission to edit the product or publish artifacts.
