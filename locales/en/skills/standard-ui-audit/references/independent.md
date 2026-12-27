# Independent acceptance by two models

## Prerequisites

- Confirm scope, budget, available inspection tools, and agent slots. Verify permission to spawn reviewers and select models or reasoning effort. Use overrides only when supported by the interface and authorized for the task. Do not change global settings or create visible chats on your own.
- Follow explicit reviewer requirements in the current request and project. If personal defaults are necessary and authorized, read only `model` and `reasoningEffort` under `reviewerA` and `reviewerB` in `standard-is-all-you-need/reviewers.json` under the user configuration directory. On Windows use `%APPDATA%`. Elsewhere use `$XDG_CONFIG_HOME` or `~/.config`. Leave absent files uncreated. Explain the impact of malformed or unusable settings.
- Verify available models and efforts using the environment's current inventory. Select a permitted available model only for unspecified roles. When specifying a model or effort with `spawn_agent`, use `fork_turns="none"` as required by the interface and provide complete neutral instructions. Retain tool-confirmed model records. Session counts, different efforts on one model, and reviewer self-reports cannot establish distinct model identities.
- When two-model requirements cannot be met, label any feasible checks as limited. Disclose unavailable requested combinations and do not substitute without permission. Honor any restriction to a specific combination.

## Procedure

Give both reviewers identical neutral cases, specifying their roles, stages, permitted changes, project criteria, entry points, build fingerprint, isolated data, and separate evidence locations. Each reviewer collects first-pass evidence without reading the other's report or conversations containing their findings. Both confirm tool availability and the same default desktop state directory. Follow [desktop coordination](coordination.md) and operate serially. Do not enumerate windows to probe capability before acquiring control.

1. Fix the target build for the audit. A acquires control, runs the [checklist](checklist.md), records observations, and releases. Neither reviewer changes the product during the first passes.
2. B acquires control, locates the target afresh, resets the same cases, and independently runs, records, and releases. Combine findings by cause only after both first passes finish. Resolve disagreements by checking build, starting state, input, and evidence. Reproduce where needed and retain unresolved differences.
3. For inspection alone, report here. Use B's current observations when the build is unchanged and B has covered the final delivery scope.
4. For authorized repairs, A fixes, self-tests, and identifies the new build. B directly retests the affected flows and nearby regressions on that same build. Reidentify changed artifacts and refresh affected evidence. Handle remaining issues within the task budget and stopping conditions.

Pass independent acceptance only when both reviewers have hands-on evidence, all required checks ran, material defects in scope are resolved, and B verified the final build. Keep detailed records private and outside version control when needed. Do not create empty reports or record complete lease credentials.
