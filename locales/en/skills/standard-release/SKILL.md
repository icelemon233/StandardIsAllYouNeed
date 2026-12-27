---
name: standard-release
description: "Use for release preparation, artifact verification, rollout and recovery planning, and authorized publication, deployment, installation, or rollback of applications, services, installers, and libraries."
---

# Release and delivery

Use the current request and project conventions to distinguish preparing a candidate, uploading, making it available, deploying, installing, and rolling back. Establish the target environment, channel, version, and authorized actions. For a packaging or assessment request, deliver the corresponding local result. Preparing a candidate does not authorize replacing a daily installation, pushing tags, or publishing.

## Identify the candidate

- Verify the actual release entry point, platform, build configuration, lockfile, and version source. Inspect pipelines, packaging scripts, and hooks for publication, upgrade, or cleanup effects. If these exceed authorization, use a supported build-only path and identify outstanding steps.
- Account for the source, uncommitted differences, dependencies, and assets used in the build. Preserve parallel work and keep unrelated changes, fixtures, credentials, and private settings out of deliverables. Record the build ID, artifact digest, signing status, and checks as appropriate.
- Select relevant checks from [delivery targets](references/targets.md). Verify launch, key flows, and affected upgrade paths with the actual deliverable in isolation. After rebuilding, signing, repacking, or changing resources, check the changed artifact and refresh affected evidence.

## Execute and recover

1. Before rollout, confirm the target identity, live version, available recovery material, success signals, and stop conditions. Verify read/write compatibility and recovery before a data format change. Use the project's established release process when available.
2. Perform only authorized actions. Stage rollout where supported and observe the version, errors, latency, and key business outcomes. After a timeout or ambiguous response, check the remote state before retrying. Pause repeated actions while the outcome is unknown.
3. When a stop condition is met, pause expansion and preserve failure evidence and recovery material. Verify rollback authority, scope, and effects on new data before restoring. If recovery risks data loss or exceeds authorization, protect the current state and explain the decision needed.
4. Verify the live version, access, and critical operations through the user's actual entry point. Recheck service and data after rollback. Preserve user files and unrelated versions. Limit cleanup to authorized items with verified ownership.

## Report the outcome

Distinguish what was built, verified, uploaded, made live, or restored. Include the relevant version, artifact path or access point, verification evidence, and remaining risks. Identify outstanding steps and unconfirmed remote state.
