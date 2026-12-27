// Run with node --test scripts/desktop-lease.test.mjs from a scratch workspace.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';

const parent = path.resolve(process.argv[2] || 'work/desktop-lease-tests');
fs.mkdirSync(parent, { recursive: true });
const root = fs.mkdtempSync(path.join(fs.realpathSync(parent), 'run-'));
const unused = path.join(root, 'unused-default');
process.env.LOCALAPPDATA = unused;
const url = new URL('./desktop-lease.mjs', import.meta.url).href;
const L = await import(url);
const fresh = () => fs.mkdtempSync(path.join(root, 'case-'));
const acquire = (stateDir, owner = 'A') => L.acquire({ stateDir, runId: 'run', owner, buildId: 'v1' });
const release = grant => L.release({ ...grant, callsSettled: true });
const stopped = { ownerStopped: true, callsSettled: true, reason: 'confirmed stopped' };
const finish = (grant, ticket) => L.finishCall({ ...grant, ...ticket, outcome: 'ok' });
const inspect = stateDir => L.status({ stateDir });
const log = stateDir => L.history({ stateDir });
const store = stateDir => path.join(stateDir, 'desktop-lease.sqlite');
after(() => {
  assert.equal(fs.existsSync(unused), false);
  const resolved = fs.realpathSync(root);
  assert.equal(path.dirname(resolved), fs.realpathSync(parent));
  assert.equal(resolved, root);
  fs.rmSync(resolved, { recursive: true, maxRetries: 3 });
});

test('status on an unused namespace creates nothing', async () => {
  const stateDir = path.join(fresh(), 'not-yet-created');
  assert.equal(await inspect(stateDir), null);
  assert.deepEqual(await log(stateDir), []);
  assert.equal(fs.existsSync(stateDir), false);
  await assert.rejects(acquire(''), /absolute/);
  await assert.rejects(acquire(path.parse(root).root), /root/);
});

test('one owner across a handoff, even with the same owner and build', async () => {
  const stateDir = fresh();
  const g = await acquire(stateDir);
  await assert.rejects(acquire(stateDir, 'B'), /already held/);
  for (const key of ['runId', 'owner', 'buildId', 'token']) {
    await assert.rejects(L.check({ ...g, [key]: 'different' }), /does not match/);
  }
  await assert.rejects(L.check({ ...g, stateDir: undefined }), /stateDir/);
  await assert.rejects(L.release({ ...g, callsSettled: false }), /Confirm/);
  const info = await inspect(stateDir);
  assert.equal(info.owner, 'A');
  assert.equal('token' in info || 'tokenHash' in info, false);
  await release(g);
  const next = await acquire(stateDir);
  await assert.rejects(release(g), /does not match/);
  await assert.rejects(L.block({ ...g, reason: 'late' }), /does not match/);
  await assert.rejects(L.recover({ ...g, ...stopped }), /does not match/);
  assert.equal((await L.check(next)).state, 'held');
  await release(next);
  assert.equal(await inspect(stateDir), null);
  assert.throws(() => fs.mkdirSync(path.join(stateDir, 'desktop-control')), { code: 'EEXIST' });
});

test('a live ticket excludes another call and handoff, stale completion cannot end a new call', async () => {
  const g = await acquire(fresh());
  const first = await L.beginCall(g);
  assert.equal((await inspect(g.stateDir)).inFlight, true);
  await assert.rejects(L.beginCall(g), /in flight/);
  await assert.rejects(release(g), /in flight/);
  await assert.rejects(L.recover({ ...g, ...stopped }), /in flight/);
  await finish(g, first);
  const second = await L.beginCall(g);
  await assert.rejects(finish(g, first), /ticket/);
  await assert.rejects(L.finishCall({ ...g, ...second }), /outcome|Specify/);
  await finish(g, second);
  await release(g);
});

test('uncertain observations require an actual new recovery ticket and nonempty evidence', async () => {
  const g = await acquire(fresh());
  const first = await L.beginCall(g);
  await L.finishCall({ ...g, ...first, outcome: 'uncertain', reason: 'wrong target' });
  await assert.rejects(L.check(g), /uncertain/);
  await assert.rejects(L.beginCall({ ...g, observationOnly: 'false' }), /boolean/);
  await assert.rejects(release(g), /Blocked/);
  const observe = () => L.beginCall({ ...g, observationOnly: true });
  const obs1 = await finish(g, await observe());
  await assert.rejects(L.resume({ ...g, ...obs1, evidence: ' ' }), /fresh/);
  await L.block({ ...g, reason: 'window changed' });
  await assert.rejects(L.resume({ ...g, ...obs1, evidence: 'old' }), /fresh/);
  const interrupted = await observe();
  await L.block({ ...g, reason: 'changed again' });
  assert.equal((await finish(g, interrupted)).observationId, null);
  const obs2 = await finish(g, await observe());
  await L.resume({ ...g, ...obs2, evidence: 'confirmed matching target' });
  await assert.rejects(L.resume({ ...g, ...obs2, evidence: 'again' }), /blocked/);
  await release(g);
});

test('lost response stays blocked and cannot silently abandon a pending call', async () => {
  const g = await acquire(fresh());
  const t = await L.beginCall(g);
  await L.block({ ...g, reason: 'response missing' });
  await assert.rejects(L.beginCall({ ...g, observationOnly: true }), /in flight/);
  assert.deepEqual(await finish(g, t), { state: 'blocked', observationId: null });
  await assert.rejects(L.beginCall(g), /uncertain/);
  await L.recover({ ...g, ...stopped });
});

test('recovery requires both confirmations and records only committed changes', async () => {
  const stateDir = fresh();
  const g = await acquire(stateDir);
  await L.block({ ...g, reason: 'lost' });
  for (const bad of [{ ownerStopped: false }, { callsSettled: false }, { callsSettled: undefined }, { reason: ' ' }]) {
    await assert.rejects(L.recover({ ...g, ...stopped, ...bad }), /Confirm/);
  }
  const db = new DatabaseSync(store(stateDir));
  try {
    db.exec("CREATE TRIGGER interrupt BEFORE DELETE ON control BEGIN SELECT RAISE(ABORT,'test interruption'); END");
    await assert.rejects(L.recover({ ...g, ...stopped }), /interruption/);
    db.exec('DROP TRIGGER interrupt');
  } finally { db.close(); }
  assert.equal((await inspect(stateDir)).state, 'blocked');
  assert.deepEqual(await log(stateDir), []);
  await L.recover({ ...g, ...stopped });
  const events = await log(stateDir);
  assert.equal(events.length, 1);
  assert.equal(events[0].previous.owner, 'A');
  assert.equal(JSON.stringify(events).includes(g.token), false);
  assert.equal(await inspect(stateDir), null);
});

test('offline recovery is bound to the exact inspected state', async () => {
  const stateDir = fresh();
  const g = await acquire(stateDir);
  const recovery = { stateDir, ...stopped, snapshot: (await inspect(stateDir)).snapshot };
  await L.block({ ...g, reason: 'changed' });
  await assert.rejects(L.recoverStopped(recovery), /changed/);
  const snapshot = (await inspect(stateDir)).snapshot;
  await assert.rejects(L.recoverStopped({ ...recovery, snapshot, callsSettled: false }), /Confirm/);
  await L.recoverStopped({ ...recovery, snapshot });
  const next = await acquire(stateDir);
  await assert.rejects(L.recoverStopped({ ...recovery, snapshot }), /changed/);
  await release(next);
});

test('empty, partial and complete legacy directories require explicit archival', async () => {
  for (const contents of [null, '{"schema":', JSON.stringify({ schema: 1, state: 'held' })]) {
    const stateDir = fresh();
    const dir = path.join(stateDir, 'desktop-control');
    fs.mkdirSync(dir);
    if (contents !== null) fs.writeFileSync(path.join(dir, 'owner.json'), contents);
    const initial = await inspect(stateDir);
    assert.equal(initial.state, 'legacy');
    await assert.rejects(acquire(stateDir), /Legacy/);
    fs.writeFileSync(path.join(dir, 'owner-1234.tmp'), 'partial update');
    await assert.rejects(L.recoverStopped({ stateDir, ...stopped, snapshot: initial.snapshot }), /Legacy/);
    const { snapshot } = await inspect(stateDir);
    const { archive } = await L.recoverStopped({ stateDir, ...stopped, snapshot });
    assert.equal((await log(stateDir))[0].archive, archive);
    assert.equal(fs.readFileSync(path.join(stateDir, archive, 'owner-1234.tmp'), 'utf8'), 'partial update');
    await release(await acquire(stateDir));
  }
});

test('an interrupted legacy migration stays visible, preserves the original and records completion once', async () => {
  const stateDir = fresh();
  const dir = path.join(stateDir, 'desktop-control');
  fs.mkdirSync(dir);
  const data = JSON.stringify({ schema: 1, owner: 'v1', runId: 'prior-run', token: 'private' });
  fs.writeFileSync(path.join(dir, 'owner.json'), data);
  const before = await inspect(stateDir);
  assert.equal(before.owner, 'v1');
  assert.equal('token' in before, false);
  await assert.rejects(acquire(stateDir), /Legacy/);
  const db = new DatabaseSync(store(stateDir));
  const recover = () => L.recoverStopped({ stateDir, ...stopped, snapshot: before.snapshot });
  try {
    db.exec("CREATE TRIGGER interrupt BEFORE INSERT ON recoveries BEGIN SELECT RAISE(ABORT,'test interruption'); END");
    await assert.rejects(recover(), /interruption/);
    db.exec('DROP TRIGGER interrupt');
  } finally { db.close(); }
  const pending = await inspect(stateDir);
  assert.equal(pending.state, 'legacy');
  assert.equal(pending.snapshot, before.snapshot);
  assert.equal(fs.readFileSync(path.join(stateDir, pending.archive, 'owner.json'), 'utf8'), data);
  assert.deepEqual(await log(stateDir), []);
  await assert.rejects(acquire(stateDir), /Legacy/);
  const { archive } = await recover();
  assert.equal(archive, pending.archive);
  assert.equal((await log(stateDir)).length, 1);
  await release(await acquire(stateDir));
});

test('unknown files and damaged records are preserved and stop the workflow', async () => {
  const other = fresh();
  const dir = path.join(other, 'desktop-control');
  fs.mkdirSync(dir);
  fs.writeFileSync(path.join(dir, 'unknown'), '');
  await assert.rejects(acquire(other), /Unexpected/);
  assert.deepEqual(fs.readdirSync(dir), ['unknown']);
  const stateDir = fresh();
  const g = await acquire(stateDir);
  const db = new DatabaseSync(store(stateDir));
  try {
    db.exec("UPDATE control SET value = json_set(value,'$.state','unknown')");
    await assert.rejects(L.check(g), /Invalid/);
    await assert.rejects(acquire(stateDir), /Invalid/);
    db.exec("UPDATE control SET value = '{\"state\":\"held\"}'");
    await assert.rejects(inspect(stateDir), /Invalid/);
  } finally { db.close(); }
  fs.truncateSync(store(stateDir), 0);
  await assert.rejects(acquire(stateDir), /Empty lease/);
});

// Each child loads the real module in a separate Node process. IPC lets all
// contenders start together and keeps grants out of the command line.
function worker() {
  const source = `
    import * as L from ${JSON.stringify(url)};
    import { DatabaseSync } from 'node:sqlite';
    process.once('message', async ({ op, args }) => {
      try {
        if (op === 'exitWithTicket') {
          const grant = await L.acquire(args);
          await L.beginCall(grant);
          process.exit(71);
        }
        if (op === 'interruptedCommit') {
          const exec = DatabaseSync.prototype.exec;
          DatabaseSync.prototype.exec = function(sql) {
            if (sql === 'COMMIT') process.exit(72);
            return exec.call(this, sql);
          };
          await L[args.operation](args);
        }
        const result = await L[op](args);
        process.send({ result }, () => process.disconnect());
      } catch (error) {
        process.send({ error: error.message }, () => process.disconnect());
      }
    });
    process.send('ready');
  `;
  const child = spawn(process.execPath, ['--input-type=module', '-e', source], {
    windowsHide: true, stdio: ['ignore', 'ignore', 'inherit', 'ipc']
  });
  let response;
  const ready = new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('exit', code => reject(new Error('Worker exited before ready: ' + code)));
    child.on('message', msg => { if (msg === 'ready') resolve(); else response = msg; });
  });
  const done = new Promise(resolve => child.once('exit', code => resolve({ code, ...response })));
  const timer = setTimeout(() => child.kill(), 20000);
  child.once('exit', () => clearTimeout(timer));
  return { ready, run(op, args) { child.send({ op, args }); return done; } };
}
async function race(jobs) {
  const children = jobs.map(() => worker());
  await Promise.all(children.map(c => c.ready));
  return Promise.all(children.map((c, i) => c.run(...jobs[i])));
}

test('eight processes racing on a fresh directory have exactly one winner', async () => {
  const stateDir = fresh();
  const jobs = Array.from({ length: 8 }, (_, i) =>
    ['acquire', { stateDir, owner: String(i), runId: 'r', buildId: 'v' }]);
  const results = await race(jobs);
  assert.equal(results.filter(r => r.result).length, 1);
  assert.equal(results.filter(r => r.error?.includes('already held')).length, 7);
  const g = results.find(r => r.result).result;
  const calls = await race(Array.from({ length: 4 }, () => ['beginCall', g]));
  assert.equal(calls.filter(r => r.error?.includes('in flight')).length, 3);
  await finish(g, calls.find(r => r.result).result);
  await release(g);
});

test('duplicate release and recovery cannot remove the next process owner', async () => {
  const stateDir = fresh();
  const g = await acquire(stateDir);
  const jobs = Array.from({ length: 8 }, (_, i) => [i % 2 ? 'recover' : 'release', { ...g, ...stopped }]);
  const children = jobs.map(() => worker());
  await Promise.all(children.map(c => c.ready));
  const attempts = children.map((c, i) => c.run(...jobs[i]));
  await Promise.any(attempts.map(async p => {
    const response = await p;
    assert.ok(response.result?.released);
  }));
  const next = await acquire(stateDir, 'B');
  const results = await Promise.all(attempts);
  assert.equal(results.filter(r => r.result).length, 1);
  assert.equal(results.filter(r => r.error?.includes('does not match')).length, 7);
  assert.equal((await L.check(next)).owner, 'B');
  assert.equal((await log(stateDir)).length, results.filter((r, i) => r.result && jobs[i][0] === 'recover').length);
  await release(next);
});

test('a competing pause always wins over an older observation', async () => {
  const stateDir = fresh();
  const g = await acquire(stateDir);
  await L.block({ ...g, reason: 'first' });
  const obs = await finish(g, await L.beginCall({ ...g, observationOnly: true }));
  const [pause, resume] = await race([
    ['block', { ...g, reason: 'second' }],
    ['resume', { ...g, ...obs, evidence: 'first observation' }]
  ]);
  assert.equal(pause.result.state, 'blocked');
  assert.ok(resume.result?.state === 'held' || resume.error?.includes('fresh'));
  assert.equal((await inspect(stateDir)).reason, 'second');
  await assert.rejects(L.beginCall(g), /uncertain/);
  await L.recover({ ...g, ...stopped });
});

test('process exit before commit rolls back acquisition, release and recovery history', async () => {
  const stateDir = fresh();
  for (const operation of ['acquire', 'release', 'recover']) {
    const args = operation === 'acquire'
      ? { stateDir, runId: 'r', owner: 'A', buildId: 'v' } : await acquire(stateDir);
    const [r] = await race([['interruptedCommit', { ...args, ...stopped, operation }]]);
    assert.equal(r.code, 72);
    assert.deepEqual(await log(stateDir), []);
    if (operation !== 'acquire') await release(args);
    assert.equal(await inspect(stateDir), null);
  }
});

test('process exit with a pending call requires confirmed offline recovery', async () => {
  const stateDir = fresh();
  const [r] = await race([['exitWithTicket', { stateDir, runId: 'r', owner: 'A', buildId: 'v' }]]);
  assert.equal(r.code, 71);
  const { snapshot, inFlight } = await inspect(stateDir);
  assert.equal(inFlight, true);
  await assert.rejects(acquire(stateDir), /already held/);
  await assert.rejects(L.recoverStopped({ stateDir, snapshot, ...stopped }), /recorded/);
  await L.recoverStopped({ stateDir, snapshot, ...stopped, pendingCallStopped: true });
  await release(await acquire(stateDir, 'B'));
});
