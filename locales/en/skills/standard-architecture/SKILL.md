---
name: standard-architecture
description: "Use to choose a technical approach, define module and data ownership, design interfaces, or plan a cross-layer migration when compatibility, tradeoffs, or sequencing need a decision."
---

# Architecture and technical design

Identify the technical decision that matters. Use the current request, observable acceptance criteria, and project conventions. When a stack is specified, design within those constraints. Keep local decisions scoped to the affected boundaries.

## Trace a real path

Follow a representative operation from entry to outcome. Identify the state owner, callers, storage, and readback path. Inspect relevant dependency versions, deployment conditions, and tests. For a new product, describe the first runnable flow and its essential dependencies. Label unverified capacity, latency, and platform assumptions.

## Decide

- Start with existing modules and shared implementations. Before adding a service, queue, cache, or shared abstraction, identify the specific constraint it resolves and its maintenance cost.
- Compare viable options against the same business constraints, including correctness, recoverability, performance, delivery cost, and operational load. Recommend one and identify evidence that would change the decision. Where practical, use an isolated sample to test the most uncertain assumption.
- Ask for a consequential decision only when information is missing and the choice affects users, external commitments, or irreversible data changes. For evaluation-only requests, leave the repository and external environment unchanged.

## Define the affected boundaries

Use the parts relevant to the risk.

- **Data and contracts.** Identify the authoritative source, stable IDs, readers, writers, and permission checks. Define fields, units, missing values, errors, and version compatibility. Identify consumers that must change together.
- **Concurrency and recovery.** Distinguish acceptance, durable completion, and visibility. Define cancellation boundaries, duplicate handling, and restart behavior. For example, after a save timeout, a client can query the commit outcome by request ID before deciding whether to retry.
- **Rollout and migration.** When clients or data formats coexist, cover read and write compatibility, activation order, cutover conditions, and fallback. Verify reads and recovery before scheduling irreversible data work.
- **Verification.** Identify where to observe success and failure. For performance decisions, specify measurement conditions and separate relevant time spent waiting, computing, transferring, rendering, or writing to disk.

## Hand off

State the decision and rationale, affected modules and contracts, and testable changes in dependency order. Explain how to detect failure and recover. Point to concrete entry points in existing projects. Maintain a separate design document only when the task or project calls for one.
