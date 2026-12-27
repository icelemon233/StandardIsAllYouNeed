---
name: standard-review
description: "Use to review a diff, commit, pull request, or specific implementation for behavior changes, regressions, data risks, and meaningful test gaps. Return reproducible findings in priority order."
---

# Change review

Use the current request to establish the review target and whether fixes are authorized. For review-only work, leave the workspace intact and report in this conversation. Posting comments to a pull request or external channel requires explicit authorization.

## Establish the comparison

- Confirm the target branch, commit, pull request, or working tree. For a branch review, verify the target branch and merge base. For uncommitted work, include staged, unstaged, and relevant untracked files. Preserve existing changes and distinguish parallel work from the requested scope.
- Establish expected behavior from the request, project conventions, and callers. If no comparison is available, review the specified implementation and state that the origin of an issue is unconfirmed.
- Read the enclosing logic, direct callers, relevant tests, and sources of generated changes. Follow the highest-impact user path first. Expand to shared implementations, defaults, configuration, and delivery entry points as risk warrants.

## Verify findings

- Find a reachable trigger for each concern. Check upstream validation, platform conditions, and failure handling. Look for evidence that could disprove the concern. Distinguish introduced defects, existing issues, and intentional behavior changes.
- Prioritize authorization failures, data corruption, incorrect results, races, and unrecoverable errors. For releases or migrations, inspect runtime resources, interface compatibility, and partial failure. Evaluate performance and maintainability within the requested scope.
- Establish consequences with a minimal input, isolated reproduction, or complete code path. Determine whether a test would fail for the wrong behavior. Tie coverage gaps to concrete risks and label open questions separately.
- Use isolated checks proportionate to the risk. Inspect unfamiliar scripts for side effects and protect real data and credentials. When execution is unavailable, explain the evidence and limits of static analysis.

## Deliver the review

Lead with findings ranked by impact and likelihood. Group common causes, identify the smallest relevant code range, and explain the trigger, expected and actual behavior, impact, evidence, and how to verify a fix. For a diff, prefer locations on changed lines. Honor the requested output format.

For example, a save reaches the server but the response times out. The retry creates a fresh request ID. Confirm that the server depends on this ID for deduplication before reporting duplicate writes. Verify the fix by dropping the response and checking the record count after a retry.

If no issue is confirmed, state the scope, checks performed, and remaining gaps. When repair is authorized, retest each finding and distinguish resolved issues from outstanding ones.
