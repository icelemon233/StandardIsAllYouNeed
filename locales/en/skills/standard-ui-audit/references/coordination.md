# Desktop coordination

The [desktop lease module](../scripts/desktop-lease.mjs) coordinates operators sharing one state directory. It performs no UI calls and cannot prevent user or external application input. Follow the UI tool's targeting, takeover, and completion rules. Pause automation during user takeover.

## Acquire and operate

Use Node.js with `node:sqlite` support, such as Node.js 24. Keep credentials in a separate persistent Node session where possible. Use only permitted APIs inside restricted UI tools. When calls are separate, register in Node, perform one UI tool call, then settle it in Node after return.

All operators must verify the module's `defaultStateDir` points to the same location. Use the default for real tasks. Only isolated module tests can supply a separate absolute `stateDir`. If loading the module fails, directories differ, or state is abnormal, pause desktop operations and continue static work.

The actual operator acquires the lease once. Coordinators do not acquire on their behalf. Set `moduleFile` to the absolute script path. Identify the run, operator, and build with `runId`, `owner`, and `buildId`. Keep the complete `grant` in the operator's private runtime. Never print it, transfer it, or include it in reports.

```js
const { pathToFileURL } = await import('node:url');
const lease = await import(pathToFileURL(moduleFile).href);
const grant = await lease.acquire({ runId, owner, buildId });
```

Before each call, run `const ticket = await lease.beginCall(grant)` and wait for success. Use one ticket per UI call and serialize its internal actions. Serialize windows, tabs, hidden windows, and automatic captures on the same desktop. Use `status()` and `check(grant)` for diagnosis only.

Once the call returns with a verified target and a trustworthy result, run `await lease.finishCall({ ...grant, ...ticket, outcome: 'ok' })`. A confirmed product failure is a settled call and a failed test case. Handle uncertainty as described below. Never settle or release unconditionally in `finally`.

## Pause and resume

- If the call returned but its result or target is uncertain, settle and pause with `await lease.finishCall({ ...grant, ...ticket, outcome: 'uncertain', reason })`. For an issue discovered later use `await lease.block({ ...grant, reason })`.
- If return is uncertain, use `block` to preserve the in-flight ticket. Wait for the call to end and settle according to its outcome. Timeouts, cancellation, and an unresponsive window do not establish that input has stopped.
- While blocked with no call pending, only recovery observation is permitted. Register, perform a read-only observation, then settle in that order. Verify window, foreground, build, and action result before resuming with fresh evidence. If the observation remains unreliable, follow the uncertain outcome path.
- System prompts may be absent from window listings. Follow tool rules for approval, sign-in, and manual takeover. Confirm the target is usable before continuing. Each block requires a fresh observation.

```js
const probe = await lease.beginCall({ ...grant, observationOnly: true });
```

Perform one supported read-only UI observation now. Once it has returned and is trustworthy, assign fresh evidence or a private reference to `evidence`, then run the following.

```js
const { observationId } = await lease.finishCall({ ...grant, ...probe, outcome: 'ok' });
await lease.resume({ ...grant, observationId, evidence });
```

## Handoff and offline recovery

Stop issuing actions and verify all calls and desktop-capable background work have ended. In normal held state, run `await lease.release({ ...grant, callsSettled: true })`. A new operator or an operator switching builds must reacquire, locate the target, and reconfirm foreground and case state. Do not reuse another operator's window handles, element indices, screenshot IDs, or coordinates.

After a module or runtime restart, inspect `await lease.status()` first. A null value indicates no holder. Acquisition is still required. Wait and recheck a busy database. Preserve the `desktop-control` marker, database, and unexpected files. Do not clear state or switch directories to bypass a block.

Offline recovery requires independent evidence that the operator stopped and all calls ended. Record the basis for those confirmations. Elapsed time is insufficient.

- With the full credentials and no pending ticket, pass all `grant` fields to `recover` along with verified `ownerStopped` and `callsSettled` flags and a nonempty `reason`.
- For lost credentials, an in-flight record after process exit, or a `legacy` state, call `recoverStopped` with the current `snapshot` from `status()`, both confirmations, and the reason. A pending ticket additionally requires separate verification that its call stopped and the `pendingCallStopped` flag.
- Reconfirm the facts after a state change or interrupted archival. Recheck status after recovery. Use `history()` for the latest 20 completed recoveries when needed. Preserve the block if evidence is insufficient.
