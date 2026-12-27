---
name: standard-implementation
description: "Implement features, diagnose and fix defects, refactor code, or integrate platform capabilities in a software project. Apply the project's stack and verify affected paths."
---

# Implementation

Identify the intended behavior, repository boundaries, code entry points, pending edits, and executable checks. Read [engineering guidance](references/engineering.md). For Windows chrome, native input, DPI, tray, devices, services, installation, or upgrades also read [Windows guidance](references/windows.md).

1. Trace the observable result to its callers, state owner, persistence, and platform layer. Reproduce a defect or establish a failing case first. Ask about consequential choices that would change the requirements.
2. Follow the project's dependencies, structure, and design. Preserve unrelated work. Fix shared causes at their owner and check affected callers. For UI changes inspect relevant design rules and shared implementations.
3. Complete a runnable end-to-end path. Validate external input and address failure, cancellation, concurrency, and recovery. Test writes with isolated fixtures. Follow the task's authorization for real data.
4. Run relevant type checks, tests, and builds. Verify the current artifact through its actual entry point. Distinguish observed behavior, simulations, and limitations. Hand off reproduction steps, changed locations, and results.
