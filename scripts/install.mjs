import { homedir } from 'node:os';
import { existsSync, lstatSync, mkdirSync, realpathSync, symlinkSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { check, checkSkill, editions, names, root } from './suite.mjs';

export function install({ language = 'zh', target, selected = [], preview = false }) {
  check(Object.hasOwn(editions, language), 'Choose zh or en');
  const home = process.env.CODEX_HOME || join(homedir(), '.codex');
  const dir = resolve(target || join(home, 'skills'));
  const entries = [];
  // Resolve and preflight the entire selection before creating any links.
  for (const name of new Set(selected.length ? selected : names)) {
    check(names.includes(name), 'Unknown skill: ' + name);
    const from = resolve(root, editions[language], name);
    checkSkill(from, name);
    const to = join(dir, name);
    const existing = lstatSync(to, { throwIfNoEntry: false });
    if (existing) {
      check(
        existing.isSymbolicLink() && existsSync(to) && realpathSync(to) === realpathSync(from),
        'Occupied skill path, left untouched: ' + to,
      );
    }
    entries.push({ name, from, to, action: existing ? 'linked' : 'create' });
  }
  if (!preview) {
    mkdirSync(dir, { recursive: true });
    for (const item of entries) {
      if (item.action === 'create')
        symlinkSync(item.from, item.to, process.platform === 'win32' ? 'junction' : 'dir');
      check(realpathSync(item.to) === realpathSync(item.from), 'Verify installed path: ' + item.to);
    }
  }
  return entries;
}

if (import.meta.main) {
  try {
    const options = { selected: [] };
    const args = process.argv.slice(2);
    while (args.length) {
      const key = args.shift();
      if (key === '--dry-run') options.preview = true;
      else if (key === '--lang' || key === '--target') {
        const value = args.shift();
        check(value && !value.startsWith('--'), 'Missing value for ' + key);
        options[key === '--lang' ? 'language' : 'target'] = value;
      } else options.selected.push(key);
    }
    for (const entry of install(options)) console.log(entry.action, entry.to, '->', entry.from);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
