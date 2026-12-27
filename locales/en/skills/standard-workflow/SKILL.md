---
name: standard-workflow
description: "Use for explicit StandardIsAllYouNeed requests or coordinating multi-stage software work. Route focused tasks directly to the relevant skill."
---

# Development workflow

Start from the result the user wants. Confirm the working directory, real entry point, project conventions, pending edits, and authorized actions. Follow explicit user choices, including requests to work outside this suite.

## Choose stages

Read only the skills relevant to this task. Use installed skills by name or read the adjacent `<skill-name>/SKILL.md` in this language edition. Run independent steps in parallel, revisit stages as needed, and reuse valid decisions.

| Need | Skill | Carry forward |
| --- | --- | --- |
| Scope or success criteria | `standard-requirements` | Scenarios, boundaries, observable expectations |
| Technical trade-offs, ownership, migration, interfaces | `standard-architecture` | Decision, contracts, failure handling, recovery |
| Inspect or edit design preferences | `standard-preferences` | Effective values and origins, writes only on request |
| Layout, interaction, responsive behavior | `standard-design` | User actions, states, visible outcomes |
| Features, fixes, refactoring, host integration | `standard-implementation` | Working change and focused checks |
| Diff review, risks, omissions | `standard-review` | Located findings, impact, retest criteria |
| Behavior, data, build, performance | `standard-testing` | Evidence for the target version and remaining gaps |
| Interactive UI audit or independent acceptance | `standard-ui-audit` | Evidence by entry and state, retest results |
| User guides, developer docs, README | `standard-docs` | Instructions matching the delivered version |
| Packaging, deployment, delivery checks | `standard-release` | Verifiable artifacts, results, recovery path |

## Run the work

- **Bug fix.** Trigger the issue, trace the shared cause and callers, make a focused change, and retest. Begin with implementation and verification when the scope is clear.
- **Feature.** Carry a runnable scenario through the stages. Make one usable path work first, then cover failure, permissions, and recovery. Return review findings to the responsible implementation and rerun affected checks.
- **Review or acceptance only.** Respect read-only scope. Report prioritized findings with evidence. Development includes focused self-checks. Start independent acceptance when requested.
- **Handoff.** Pass the goal, applicable rules, key decisions, candidate identity, verified results, and gaps. A short conversation update suffices for small tasks. When working alone, apply the same inputs and completion criteria to the available steps. State missing capabilities.

Deliver the requested result. Check authorization before changing shared rules, replacing an everyday installation, publishing, or sending materials. Report actual coverage and remaining limitations.
