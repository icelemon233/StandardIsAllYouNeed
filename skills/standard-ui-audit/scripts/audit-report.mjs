import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const methods = ['pointer', 'keyboard', 'touch', 'visual', 'measurement', 'assistive'];
function requireValue(ok, message) {
  if (!ok) throw new Error(message);
}
function text(item, key) {
  const value = item?.[key];
  requireValue(
    typeof value === 'string' && value.trim(),
    'Missing ' + key + ' for ' + (item?.id ?? 'record'),
  );
  return value.trim();
}
function checkEvidence(record, directory) {
  const evidence = record.evidence;
  requireValue(Array.isArray(evidence) && evidence.length, 'Missing evidence for ' + record.id);
  for (const ref of evidence) {
    if (ref?.file !== undefined) {
      const file = path.resolve(directory, text(ref, 'file'));
      const stat = statSync(file, { throwIfNoEntry: false });
      requireValue(
        stat?.isFile() && stat.size > 0,
        'Evidence file missing or empty for ' + record.id,
      );
    } else {
      text(ref, 'observation');
    }
  }
}

// A report checks the declared coverage and evidence references, not visual truth.
export function summarize(plan, results, directory = process.cwd()) {
  const build = text(plan, 'build');
  requireValue(Array.isArray(plan.cases) && plan.cases.length, 'Plan must contain cases');
  requireValue(Array.isArray(results), 'Results must be an array');
  const planned = new Map();
  for (const item of plan.cases) {
    const id = text(item, 'id');
    requireValue(!planned.has(id), 'Duplicate planned case ' + id);
    for (const key of ['page', 'component', 'state', 'action', 'expected']) text(item, key);
    requireValue(methods.includes(item.method), 'Missing or invalid method for ' + id);
    requireValue(
      item.required === undefined || typeof item.required === 'boolean',
      'Invalid required flag for ' + id,
    );
    planned.set(id, item);
  }
  const counts = { pass: 0, fail: 0, blocked: 0, untested: 0, na: 0 };
  const records = new Map();
  for (const record of results) {
    const id = text(record, 'id');
    requireValue(planned.has(id), 'Unplanned case ' + id);
    requireValue(!records.has(id), 'Duplicate result ' + id);
    requireValue(text(record, 'build') === build, 'Build mismatch for ' + id);
    const status = text(record, 'status');
    requireValue(Object.hasOwn(counts, status), 'Invalid status for ' + id);
    requireValue(
      status !== 'na' || planned.get(id).required === false,
      'Required case cannot be excluded. Use blocked or untested for ' + id,
    );
    if (status === 'pass' || status === 'fail') {
      requireValue(record.method === planned.get(id).method, 'Method mismatch for ' + id);
      text(record, 'actual');
      checkEvidence(record, directory);
    } else {
      text(record, 'reason');
    }
    records.set(id, { ...record, status });
  }
  const remaining = [];
  for (const [id, item] of planned) {
    const record = records.get(id);
    const status = record?.status ?? 'untested';
    counts[status]++;
    if (status !== 'pass') {
      const { page, component, state, action, expected } = item;
      const detail = record?.actual || record?.reason || 'Missing result';
      remaining.push({ id, page, component, state, action, expected, status, detail });
    }
  }
  const applicable = planned.size - counts.na;
  return {
    build,
    planned: planned.size,
    applicable,
    observed: counts.pass + counts.fail,
    counts,
    remaining,
    allApplicablePassed: applicable > 0 && counts.pass === applicable,
  };
}

if (import.meta.main) {
  try {
    const [plan, results, ...rest] = process.argv.slice(2);
    requireValue(
      plan && results && !rest.length,
      'Usage: node audit-report.mjs plan.json results.json',
    );
    const read = (file) => JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
    const report = summarize(read(plan), read(results), path.dirname(path.resolve(results)));
    console.log(JSON.stringify(report, null, 2));
    if (!report.allApplicablePassed) process.exitCode = 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
