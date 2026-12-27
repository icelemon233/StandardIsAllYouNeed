// Cooperative desktop lease. No UI calls or timers. Keep transactions short:
// a durable call ticket, not an open database connection, spans each UI call.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

const local = globalThis.process?.env?.LOCALAPPDATA
  || (os.platform() === 'win32' ? path.join(os.homedir(), 'AppData', 'Local') : os.tmpdir());
// Stable coordination namespace shared by every operator on this desktop.
export const defaultStateDir = path.join(local, 'Codex', 'ui-check');

function requireThat(condition, message) {
  if (!condition) throw new Error(message);
}
const text = value => typeof value === 'string' && value.trim().length > 0;
const hash = value => createHash('sha256').update(value).digest('hex');
const now = () => new Date().toISOString();
const identityKeys = ['runId', 'owner', 'buildId'];
function directory(options, grant = false) {
  const dir = !grant && options.stateDir === undefined ? defaultStateDir : options.stateDir;
  requireThat(text(dir) && path.isAbsolute(dir), 'Use an absolute stateDir from the grant.');
  const base = path.resolve(dir);
  requireThat(base !== path.parse(base).root, 'A drive root cannot be a lease directory.');
  return base;
}

// The old module used mkdir("desktop-control"). A permanent empty file at
// exactly that path fences old clients even when the new lease is idle.
function inspectFence(file) {
  const stat = fs.lstatSync(file, { throwIfNoEntry: false });
  if (!stat) return null;
  if (stat.isFile() && stat.size === 0) return 'v2';
  requireThat(stat.isDirectory(), 'Unexpected desktop-control entry. Preserve and inspect it.');
  const signature = createHash('sha256').update([stat.ino, stat.birthtimeMs, stat.mtimeMs].join('/'));
  const details = { schema: 1, state: 'legacy' };
  for (const name of fs.readdirSync(file).sort()) {
    const entry = path.join(file, name);
    requireThat(/^(owner\.json|owner-[0-9a-f-]+\.tmp)$/i.test(name)
      && fs.lstatSync(entry).isFile(), 'Unexpected legacy files. Preserve and inspect them.');
    const data = fs.readFileSync(entry);
    signature.update(name).update(hash(data));
    if (name === 'owner.json') {
      try {
        const owner = JSON.parse(data);
        for (const key of identityKeys) if (text(owner?.[key])) details[key] = owner[key];
      } catch { /* A truncated v1 record still needs an explicit, confirmed recovery. */ }
    }
  }
  return { ...details, snapshot: signature.digest('hex') };
}

function validate(value) {
  requireThat(value?.schema === 2 && identityKeys.every(key => text(value[key]))
    && text(value.tokenHash) && /^[0-9a-f]{64}$/.test(value.tokenHash)
    && text(value.createdAt) && text(value.revision)
    && (value.state === 'held' ? value.reason === null : value.state === 'blocked' && text(value.reason))
    && (value.call === null || (text(value.call?.id) && typeof value.call.recovery === 'boolean'
      && (!value.call.recovery || value.state === 'blocked')))
    && (value.observation === null || (value.state === 'blocked' && !value.call && text(value.observation))),
  'Invalid desktop control record. Stop and inspect the database.');
  return value;
}

function summary(v) {
  if (!v) return null;
  const { schema, runId, owner, buildId, createdAt, state, reason, revision } = v;
  return { schema, runId, owner, buildId, createdAt, state, reason,
    inFlight: v.call !== null, snapshot: revision };
}

function recordRecovery(db, previous, reason, archive = null) {
  db.prepare('INSERT INTO recoveries(previous, reason, archive, recoveredAt) VALUES(?,?,?,?)')
    .run(JSON.stringify(previous), reason, archive, now());
}

// Renaming a v1 directory is outside SQLite. Persist the intended destination
// first, so interruption after rename is visible and never counted as success.
function handleLegacy(db, fence, found, action, options) {
  const pending = db.prepare('SELECT snapshot FROM migration WHERE id=1').get();
  const base = path.dirname(fence);
  let legacy = found;
  if (pending) {
    requireThat(/^[a-f0-9]{64}$/.test(pending.snapshot), 'Invalid archive record.');
    const archive = 'legacy-' + pending.snapshot;
    const stat = fs.lstatSync(path.join(base, archive), { throwIfNoEntry: false });
    if (stat) {
      requireThat(stat.isDirectory(), 'Unexpected legacy archive. Stop and inspect.');
      legacy = { schema: 1, state: 'legacy', snapshot: pending.snapshot, archive };
    }
  }
  if (legacy?.state !== 'legacy') return null;
  if (action === 'status') return legacy;
  requireThat(action === 'orphan' && options.snapshot === legacy.snapshot,
    'Legacy desktop control exists. Inspect status before confirmed recovery.');
  const archive = 'legacy-' + legacy.snapshot;
  if (!legacy.archive) {
    db.prepare('INSERT OR REPLACE INTO migration VALUES(1,?)').run(legacy.snapshot);
    db.exec('COMMIT; BEGIN IMMEDIATE');
    requireThat(inspectFence(fence)?.snapshot === legacy.snapshot
      && db.prepare('SELECT snapshot FROM migration WHERE id=1').get()?.snapshot === legacy.snapshot,
    'Legacy state changed. Recheck owner and calls.');
    fs.renameSync(fence, path.join(base, archive));
  }
  // A second legacy client could have acquired in the rename gap. Never
  // remove its directory. New acquisition will see it and stay blocked.
  if (!inspectFence(fence)) fs.closeSync(fs.openSync(fence, 'wx', 0o600));
  recordRecovery(db, legacy, options.reason, archive);
  db.exec('DELETE FROM migration; COMMIT');
  return { released: true, archive };
}

// All competing mutations read their current owner *after* taking the SQLite
// write lock. A failed COMMIT never returns a grant or a successful handoff.
function transaction(base, action, options, fn) {
  const file = path.join(base, 'desktop-lease.sqlite');
  const fence = path.join(base, 'desktop-control');
  const reading = action === 'status' || action === 'history';
  if (reading && !fs.existsSync(file)) {
    const before = inspectFence(fence);
    if (!fs.existsSync(file)) {
      requireThat(before !== 'v2', 'Lease database is missing. Do not reset the marker.');
      return action === 'history' ? [] : before;
    }
  }
  if (action === 'acquire') fs.mkdirSync(base, { recursive: true, mode: 0o700 });
  if (!reading && action !== 'acquire' && action !== 'orphan') {
    requireThat(fs.existsSync(file), 'No active desktop lease.');
  }
  const db = new DatabaseSync(file);
  try {
    db.exec('PRAGMA busy_timeout = 5000; PRAGMA synchronous = FULL');
    db.exec(reading ? 'BEGIN' : 'BEGIN IMMEDIATE');
    const version = db.prepare('PRAGMA user_version').get().user_version;
    requireThat(version === 0 || version === 2, 'Unknown desktop lease database version.');
    if (version === 0) {
      requireThat(!db.prepare('SELECT 1 FROM sqlite_schema LIMIT 1').get(), 'Unexpected lease database.');
      const before = inspectFence(fence);
      requireThat(before !== 'v2', 'Empty lease database with an existing marker. Stop and inspect.');
      if (reading) return action === 'history' ? [] : before;
      requireThat(action === 'acquire' || action === 'orphan', 'No active desktop lease.');
      // Commit the schema before placing the v1 fence. An interrupted first
      // acquisition then has either no marker or an intact, empty database.
      db.exec(`CREATE TABLE control (id INTEGER PRIMARY KEY CHECK(id=1), value TEXT NOT NULL) STRICT;
        CREATE TABLE migration (id INTEGER PRIMARY KEY CHECK(id=1), snapshot TEXT NOT NULL) STRICT;
        CREATE TABLE recoveries (
          previous TEXT NOT NULL, reason TEXT NOT NULL, archive TEXT, recoveredAt TEXT NOT NULL
        ) STRICT;
        PRAGMA user_version = 2; COMMIT; BEGIN IMMEDIATE`);
    }

    const row = db.prepare('SELECT value FROM control WHERE id=1').get();
    const current = row ? validate(JSON.parse(row.value)) : null;
    const found = inspectFence(fence);
    requireThat(!current || found === 'v2', 'Active desktop control marker changed. Stop and inspect.');
    if (!current && action !== 'history') {
      const result = handleLegacy(db, fence, found, action, options);
      if (result) return result;
    }
    if (!found && action === 'acquire') fs.closeSync(fs.openSync(fence, 'wx', 0o600));
    const result = fn(current, db);
    if (result.next !== undefined) {
      if (result.next === null) db.exec('DELETE FROM control WHERE id=1');
      else {
        const serialized = JSON.stringify(validate(result.next));
        db.prepare('INSERT OR REPLACE INTO control(id,value) VALUES(1,?)').run(serialized);
      }
    }
    db.exec('COMMIT');
    return result.returnValue;
  } finally {
    // Closing also rolls back an exception, including failed validation or a busy COMMIT.
    db.close();
  }
}

export async function status(options = {}) {
  return transaction(directory(options), 'status', options, v => ({ returnValue: summary(v) }));
}

export async function history(options = {}) {
  return transaction(directory(options), 'history', options, (_, db) => ({
    returnValue: db.prepare('SELECT * FROM recoveries ORDER BY rowid DESC LIMIT 20').all()
      .map(row => ({ ...row, previous: JSON.parse(row.previous) }))
  }));
}

export async function acquire(options) {
  const stateDir = directory(options);
  const { runId, owner, buildId } = options;
  for (const key of identityKeys) requireThat(text(options[key]), 'Missing ' + key + '.');
  return transaction(stateDir, 'acquire', options, current => {
    requireThat(!current, 'Desktop control is already held. Wait for a confirmed handoff.');
    const token = randomUUID();
    const next = { schema: 2, runId, owner, buildId, tokenHash: hash(token), state: 'held',
      createdAt: now(), revision: randomUUID(), reason: null, call: null, observation: null };
    return { next, returnValue: { schema: 2, stateDir, runId, owner, buildId, token } };
  });
}

function owned(options, update) {
  const base = directory(options, true);
  requireThat(options.schema === 2 && text(options.token)
    && identityKeys.every(k => text(options[k])), 'Use the complete grant.');
  return transaction(base, 'owned', options, (v, db) => {
    requireThat(v && v.tokenHash === hash(options.token)
      && identityKeys.every(key => v[key] === options[key]), 'Grant does not match the current desktop lease.');
    return update(v, db);
  });
}
function changed(v, response) {
  v.revision = randomUUID();
  return { next: v, returnValue: response ?? summary(v) };
}
function idle(v) {
  requireThat(!v.call, 'A desktop call is still in flight.');
}
function canStart(v, options) {
  idle(v);
  requireThat(options.observationOnly === undefined || typeof options.observationOnly === 'boolean',
    'observationOnly must be a boolean.');
  requireThat(v.state === 'held' || options.observationOnly === true,
    'Desktop observation is uncertain. Only recovery observation is allowed.');
}

// Diagnostic snapshot only. beginCall is the authorization step for real work.
export async function check(options) {
  return owned(options, v => {
    canStart(v, options);
    return { returnValue: summary(v) };
  });
}

export async function beginCall(options) {
  return owned(options, v => {
    canStart(v, options);
    const observationOnly = options.observationOnly === true;
    const callId = randomUUID();
    v.observation = null;
    v.call = { id: callId, recovery: observationOnly && v.state === 'blocked' };
    return changed(v, { callId, observationOnly });
  });
}

function uncertain(v, reason) {
  requireThat(text(reason), 'A blocking reason is required.');
  v.state = 'blocked';
  v.reason = reason;
  v.observation = null;
  if (v.call) v.call.recovery = false;
}

export async function finishCall(options) {
  return owned(options, v => {
    requireThat(v.call && v.call.id === options.callId, 'Call ticket is no longer current.');
    requireThat(['ok', 'uncertain'].includes(options.outcome), 'Specify ok or uncertain.');
    const { recovery } = v.call;
    v.call = null;
    if (options.outcome === 'uncertain') uncertain(v, options.reason);
    else if (recovery) v.observation = randomUUID();
    return changed(v, { state: v.state, observationId: v.observation });
  });
}

export async function block(options) {
  return owned(options, v => {
    uncertain(v, options.reason);
    return changed(v);
  });
}

export async function resume(options) {
  return owned(options, v => {
    idle(v);
    requireThat(v.state === 'blocked', 'Only blocked control can resume.');
    requireThat(text(options.evidence) && v.observation && options.observationId === v.observation,
      'Supply fresh observation evidence from this block.');
    v.state = 'held';
    v.reason = null;
    v.observation = null;
    return changed(v);
  });
}

function settled(options) {
  requireThat(options.callsSettled === true, 'Confirm all UI calls have returned before handoff.');
}
function stopped(options) {
  settled(options);
  requireThat(options.ownerStopped === true && text(options.reason),
    'Confirm the old owner has stopped and provide a recovery reason.');
}
function removed(v) {
  const { runId, owner, buildId } = v;
  return { next: null, returnValue: { released: true, runId, owner, buildId } };
}

export async function release(options) {
  settled(options);
  return owned(options, v => {
    idle(v);
    requireThat(v.state === 'held', 'Blocked control requires recovery before handoff.');
    return removed(v);
  });
}

export async function recover(options) {
  stopped(options);
  return owned(options, (v, db) => {
    idle(v);
    recordRecovery(db, summary(v), options.reason);
    return removed(v);
  });
}

// Explicit offline recovery for a lost grant, a stopped process leaving an
// unfinished ticket, or a v1 directory. Never infer a stop from elapsed time.
export async function recoverStopped(options) {
  stopped(options);
  requireThat(text(options.snapshot), 'Supply the confirmed snapshot from status.');
  return transaction(directory(options), 'orphan', options, (v, db) => {
    requireThat(v && options.snapshot === v.revision, 'Desktop state changed. Recheck owner and calls.');
    requireThat(!v.call || options.pendingCallStopped === true,
      'Confirm the recorded UI call has also stopped.');
    recordRecovery(db, summary(v), options.reason);
    return removed(v);
  });
}
