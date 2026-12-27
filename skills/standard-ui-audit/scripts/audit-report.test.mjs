import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { summarize } from './audit-report.mjs';

const item = {
  id: 'tabs',
  page: 'Settings',
  component: 'tabs',
  state: 'first selected',
  method: 'pointer',
  action: 'hover second tab',
  expected: 'selection stays visible',
};
const plan = { build: 'candidate-7', cases: [item] };
const result = {
  id: item.id,
  build: plan.build,
  method: 'pointer',
  status: 'pass',
  actual: 'first underline still visible',
  evidence: [{ observation: 'A, run 7, first hover' }],
};

test('a missing case stays in the denominator and results keep the page and state', () => {
  const missing = { ...item, id: 'cleanup', page: 'Cleanup' };
  const summary = summarize({ ...plan, cases: [item, missing] }, [result]);
  assert.equal(summary.applicable, 2);
  assert.equal(summary.observed, 1);
  assert.equal(summary.counts.untested, 1);
  assert.equal(summary.remaining[0].page, missing.page);
  assert.equal(summary.allApplicablePassed, false);
});

test('build, case identity, input method and evidence are required', () => {
  for (const patch of [
    { build: 'other' },
    { id: 'unexpected' },
    { method: 'visual' },
    { actual: ' ' },
    { evidence: [] },
    { evidence: [{ file: 'unavailable-evidence.png' }] },
    { status: 'skip' },
    { status: 'na' },
    { status: 'blocked' },
  ]) {
    assert.throws(() => summarize(plan, [{ ...result, ...patch }]));
  }
  assert.throws(() => summarize(plan, [result, result]));
  assert.throws(() => summarize({ ...plan, cases: [item, item] }, [result]));
  assert.throws(() => summarize({ ...plan, cases: [] }, []));
});

test('failed, blocked and untested runs cannot pass', () => {
  for (const status of ['fail', 'blocked', 'untested']) {
    const report = summarize(plan, [{ ...result, status, reason: 'fixture condition' }]);
    assert.equal(report.counts[status], 1);
    assert.equal(report.allApplicablePassed, false);
  }
  assert.equal(summarize(plan, [result]).allApplicablePassed, true);
});

test('a screenshot cannot pass a missing required pointer check via an exclusion', () => {
  const screen = { ...item, id: 'screen', method: 'visual' };
  const observed = { ...result, id: 'screen', method: 'visual' };
  const excluded = { id: item.id, build: plan.build, status: 'na', reason: 'no desktop' };
  for (const required of [true, undefined]) {
    const scope = { ...plan, cases: [screen, { ...item, required }] };
    assert.throws(() => summarize(scope, [observed, excluded]), /Required case/);
    assert.equal(
      summarize(scope, [observed, { ...excluded, status: 'blocked' }]).allApplicablePassed,
      false,
    );
  }
  const optional = { ...item, required: false };
  const na = { ...excluded, reason: 'touch-only product' };
  assert.equal(summarize({ ...plan, cases: [optional] }, [na]).allApplicablePassed, false);
  assert.equal(
    summarize({ ...plan, cases: [screen, optional] }, [observed, na]).allApplicablePassed,
    true,
  );
});

test('CLI resolves local evidence beside results and separates gaps from invalid input', (t) => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'standard-audit-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const records = path.join(dir, 'results.json');
  const scope = path.join(dir, 'plan.json');
  const cli = path.join(import.meta.dirname, 'audit-report.mjs');
  writeFileSync(scope, JSON.stringify(plan));
  const run = (data) => {
    writeFileSync(records, JSON.stringify(data));
    return spawnSync(process.execPath, [cli, scope, records], {
      encoding: 'utf8',
      windowsHide: true,
    });
  };
  assert.equal(run([]).status, 1);
  const data = [{ ...result, evidence: [{ file: 'trace.txt' }] }];
  writeFileSync(path.join(dir, 'trace.txt'), '');
  assert.equal(run(data).status, 2);
  writeFileSync(path.join(dir, 'trace.txt'), result.actual);
  const ok = run(data);
  assert.equal(ok.status, 0, ok.stderr);
  assert.equal(JSON.parse(ok.stdout).counts.pass, 1);
});
