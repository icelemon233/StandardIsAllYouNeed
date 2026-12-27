import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  mkdirSync,
  writeFileSync,
  rmSync,
  appendFileSync,
  renameSync,
  symlinkSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { checkSkill, names, root, editions, read, verifySuite } from '../scripts/suite.mjs';
import { install } from '../scripts/install.mjs';
import { sync } from '../scripts/sync.mjs';

function temporary(t) {
  const folder = mkdtempSync(join(tmpdir(), 'standard-suite-'));
  t.after(() => rmSync(folder, { recursive: true, force: true, maxRetries: 3 }));
  return folder;
}

for (const [language, edition] of Object.entries(editions)) {
  test(language + ': standalone copies need no sibling skills', (t) => {
    const folder = temporary(t);
    for (const name of names) {
      const dest = join(folder, name);
      cpSync(join(root, edition, name), dest, { recursive: true });
      checkSkill(dest, name, false);
      rmSync(dest, { recursive: true });
    }
  });
  test(language + ': link installation supports repeat runs and working CLI tools', (t) => {
    const temp = temporary(t);
    const target = join(temp, 'skills with spaces');
    const selected = ['standard-workflow', 'standard-preferences', 'standard-ui-audit'];
    const options = { language, target, selected };
    install({ ...options, preview: true });
    assert.equal(existsSync(target), false);
    assert.equal(install(options).length, selected.length);
    assert.ok(install(options).every((entry) => entry.action === 'linked'));
    for (const name of selected)
      assert.equal(realpathSync(join(target, name)), realpathSync(join(root, edition, name)));
    const cli = join(target, selected[1], 'scripts/config.mjs');
    const run = spawnSync(
      process.execPath,
      [cli, 'resolve', '--user-dir', join(temp, 'personal'), '--project', temp],
      { encoding: 'utf8', windowsHide: true },
    );
    assert.equal(run.status, 0, run.stderr);
    const state = JSON.parse(run.stdout);
    assert.equal(state.effective.schemaVersion, 1);
    assert.equal(existsSync(state.files.project), false);
    const docs = read(join(target, selected[2], 'references/report.md'));
    const example = [...docs.matchAll(/```json\n([\s\S]*?)\n```/g)].map((m) => JSON.parse(m[1]));
    assert.equal(example.length, 2);
    const args = example.map((v, i) => {
      const file = join(temp, i + '.json');
      writeFileSync(file, JSON.stringify(v));
      return file;
    });
    const report = spawnSync(
      process.execPath,
      [join(target, selected[2], 'scripts/audit-report.mjs'), ...args],
      { encoding: 'utf8', windowsHide: true },
    );
    assert.equal(report.status, 0, report.stderr);
    assert.equal(JSON.parse(report.stdout).allApplicablePassed, true);
  });
}

test('conflicting skills and unknown names stop installation before unrelated writes', (t) => {
  const target = temporary(t);
  const existing = join(target, names[1]);
  mkdirSync(existing);
  writeFileSync(join(existing, 'SKILL.md'), 'custom');
  assert.throws(() => install({ target, selected: names.slice(0, 2) }), /Occupied/);
  assert.throws(() => install({ target, selected: ['../other'] }), /Unknown/);
  assert.equal(existsSync(join(target, names[0])), false);
  assert.equal(read(join(existing, 'SKILL.md')), 'custom');
});

test('reject missing references, cross-skill links, inactive names and private files', (t) => {
  const dir = temporary(t);
  const name = 'standard-design';
  cpSync(join(root, 'skills', name), dir, { recursive: true });
  const entry = join(dir, 'SKILL.md');
  const src = read(entry);
  appendFileSync(entry, '\n[external](../other/SKILL.md)');
  assert.throws(() => checkSkill(dir, name), /external/);
  writeFileSync(entry, src + '\n[missing](references/none.md)');
  assert.throws(() => checkSkill(dir, name), /Missing/);
  writeFileSync(entry, src + '\nUse $ui-check here.');
  assert.throws(() => checkSkill(dir, name), /Inactive/);
  writeFileSync(entry, src);
  writeFileSync(join(dir, 'private.json'), '{}');
  assert.throws(() => checkSkill(dir, name), /unexpected file/);
});

test('syntax checks parse scripts without executing them', (t) => {
  const base = temporary(t),
    name = 'standard-preferences';
  cpSync(join(root, 'skills', name), base, { recursive: true });
  const script = join(base, 'web/app.js');
  appendFileSync(script, '\nthrow new Error("do not run");');
  checkSkill(base, name);
  appendFileSync(script, '\nexport const missing = ;');
  assert.throws(() => checkSkill(base, name));
});

test('a private note outside the skill folders cannot enter the public tree', (t) => {
  const base = temporary(t);
  for (const file of [
    'AGENTS.md',
    'README.md',
    'README.zh-CN.md',
    'LICENSE',
    '.gitattributes',
    '.gitignore',
    'package.json',
    '.github',
    'scripts',
    'tests',
    'skills',
    'locales',
  ])
    cpSync(join(root, file), join(base, file), { recursive: true });
  writeFileSync(join(base, 'session-notes.md'), 'private');
  assert.throws(() => verifySuite(base), /Unexpected public file: session-notes.md/);
});

test('sync repairs drift, leaves translations alone and refuses linked destinations', (t) => {
  const base = temporary(t);
  for (const dir of ['skills', 'locales'])
    cpSync(join(root, dir), join(base, dir), { recursive: true });
  const relative = 'standard-preferences/config.schema.json';
  const dest = join(base, editions.en);
  const file = join(dest, relative);
  const english = join(dest, 'standard-preferences/SKILL.md');
  const before = read(english);
  writeFileSync(file, '{}');
  assert.throws(() => verifySuite(base), /Shared file differs/);
  assert.equal(sync('zh', base), 1);
  assert.equal(read(file), read(join(base, editions.zh, relative)));
  assert.equal(read(english), before);
  const outside = join(base, 'outside');
  const scripts = join(dest, 'standard-ui-audit/scripts');
  renameSync(scripts, outside);
  symlinkSync(outside, scripts, process.platform === 'win32' ? 'junction' : 'dir');
  writeFileSync(file, '{}');
  assert.throws(() => sync('zh', base), /Unsafe path/);
  assert.equal(readFileSync(file, 'utf8'), '{}');
});
