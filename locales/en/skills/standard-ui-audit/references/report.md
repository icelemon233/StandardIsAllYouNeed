# Check audit coverage

Run the [coverage checker](../scripts/audit-report.mjs) with Node.js 24 when useful. Keep two UTF-8 JSON files in a private test directory. Define cases from the requested scope, page inventory, and project rules before recording results. Give each combination of page, component, initial state, and action its own ID.

Example `plan.json`

```json
{
  "build": "candidate-7",
  "cases": [{
    "id": "settings-tabs-hover",
    "required": true,
    "page": "Settings",
    "component": "Category tabs",
    "state": "First selected, light theme, wide window",
    "method": "pointer",
    "action": "Hover over the second tab",
    "expected": "First stays selected and second shows the project's hover feedback"
  }]
}
```

Example `results.json`

```json
[
  {
    "id": "settings-tabs-hover",
    "build": "candidate-7",
    "method": "pointer",
    "status": "pass",
    "actual": "First underline remains visible, second label darkens, text bounds stay fixed",
    "evidence": [{"observation": "Reviewer A, run 7, Settings view during second-tab hover"}]
  }
]
```

```sh
node "<skill>/scripts/audit-report.mjs" plan.json results.json
```

- Identify the actual artifact with `build`. Methods are `pointer`, `keyboard`, `touch`, `visual`, `measurement`, and `assistive`. Both passes and failures require a matching method, actual result, and evidence. Use a traceable session observation or a nonempty file such as `{"file":"captures/hover.png"}`, relative to the results file.
- Cases are required by default. Record `pass` or `fail` after testing. Missing desktop access, tools, permissions, or data mean `blocked`. Use `untested` for a pending case. Reserve `na` for genuinely inapplicable cases explicitly planned with `"required": false`. These last three states require a `reason`. Missing results count as untested.
- Add newly discovered entries to the plan. Retain case IDs across retests with separate results for each build, reviewer, and round.
- Exit code 0 means at least one applicable case and all applicable results marked passed. Code 1 means failures, blocks, gaps, or no applicable cases. Code 2 indicates invalid input, IDs, builds, methods, or evidence references.
- The script checks declared coverage and evidence references. Review the inventory, observations, visuals, reviewer independence, and retest requirements separately.
