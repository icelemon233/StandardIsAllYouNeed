# StandardIsAllYouNeed

English | [简体中文](./README.zh-CN.md)

A collection of 11 skills for coding agents. Use [`$standard-workflow`](locales/en/skills/standard-workflow/SKILL.md) to take a feature from requirements through verification, or choose a single skill for a code review, a UI audit, or a release. Each skill follows your project's stack and design conventions.

## Install in Codex

Use Git and a current Node.js 24.x release. Clone the repository into a directory you plan to keep. The installer links the selected skills to this checkout, so pulling updates also updates the linked skills.

```sh
git clone https://github.com/icelemon233/StandardIsAllYouNeed.git
cd StandardIsAllYouNeed
node scripts/install.mjs --lang en --dry-run
node scripts/install.mjs --lang en
```

The dry run prints each source and destination. The installer checks all selected paths before creating links under `$CODEX_HOME/skills` or `~/.codex/skills`. It stops on conflicts and leaves existing skills intact. Refresh your skills or open a new session, then try a request in your project.

```text
Use $standard-workflow to let users cancel an export.
Keep the file format unchanged. Verify that cancellation leaves no partial file
and that retrying produces a readable export.
```

<details>
<summary>Install a subset, choose another language, or use a different agent</summary>

For just the design and audit skills, run this command in the checkout instead of installing the full set.

```sh
node scripts/install.mjs --lang en standard-design standard-ui-audit
```

Choose `--lang zh` for Chinese, the default. Each skill name takes one language per destination. Use `--target "<directory>"` to choose a different destination.

For other agents, import complete skill folders from [English](locales/en/skills) or [简体中文](skills) using the agent's instructions. File-based agents can read a skill's `SKILL.md` directly.

</details>

## Choose a skill

| Skill | Use it to |
| --- | --- |
| [`standard-workflow`](locales/en/skills/standard-workflow/SKILL.md) | Choose the relevant stages and carry acceptance criteria between them. |
| [`standard-requirements`](locales/en/skills/standard-requirements/SKILL.md) | Turn a request into scenarios, scope, and observable results. |
| [`standard-architecture`](locales/en/skills/standard-architecture/SKILL.md) | Compare designs and define data ownership, interfaces, and recovery. |
| [`standard-preferences`](locales/en/skills/standard-preferences/SKILL.md) | Inspect effective settings or edit personal and project preferences locally. |
| [`standard-design`](locales/en/skills/standard-design/SKILL.md) | Define responsive layouts, interaction states, and keyboard behavior. |
| [`standard-implementation`](locales/en/skills/standard-implementation/SKILL.md) | Build features, fix defects, and verify affected callers. |
| [`standard-review`](locales/en/skills/standard-review/SKILL.md) | Review changes for reproducible defects and regression risks. |
| [`standard-testing`](locales/en/skills/standard-testing/SKILL.md) | Test behavior, data integrity, performance, and build outputs. |
| [`standard-ui-audit`](locales/en/skills/standard-ui-audit/SKILL.md) | Exercise real controls and report coverage by page, component, and state. |
| [`standard-docs`](locales/en/skills/standard-docs/SKILL.md) | Write user guides, API references, and project READMEs. |
| [`standard-release`](locales/en/skills/standard-release/SKILL.md) | Check packages and rollback plans, then carry out authorized delivery steps. |

## Audit an interface

```text
Use $standard-ui-audit to review the tabs on Settings and Export.
Check hover, arrow keys, and visible focus against this project's design.
Report defects and untested states. Do not change the app.
```

The agent uses the [interaction checklist](locales/en/skills/standard-ui-audit/references/checklist.md) to plan the checks. Hands-on verification requires access to the running interface and a supported UI tool. The optional [coverage report](locales/en/skills/standard-ui-audit/references/report.md) flags missing results, mismatched builds, and required cases marked inapplicable.

## Validate the suite

Run `node scripts/check.mjs` from the repository root to check both editions, test standalone installations, and exercise the configuration and audit tools.

[Maintenance guide](AGENTS.md) · [MIT license](LICENSE)
