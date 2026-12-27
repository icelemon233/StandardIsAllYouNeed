import { readdirSync, readFileSync, lstatSync } from 'node:fs';
import { resolve, dirname, relative, isAbsolute, sep } from 'node:path';
import { execFileSync } from 'node:child_process';

export const root = resolve(import.meta.dirname, '..');
export const editions = { zh: 'skills', en: 'locales/en/skills' };
export const contents = {
  'standard-workflow': [],
  'standard-requirements': [],
  'standard-architecture': [],
  'standard-design': ['references/ui.md', 'references/web.md'],
  'standard-preferences': [
    'config.schema.json',
    'scripts/config-core.mjs',
    'scripts/config-server.mjs',
    'scripts/config-values.mjs',
    'scripts/config.mjs',
    'scripts/config.test.mjs',
    'web/app.js',
    'web/index.html',
    'web/locales.js',
    'web/styles.css',
  ],
  'standard-implementation': ['references/engineering.md', 'references/windows.md'],
  'standard-review': [],
  'standard-testing': ['references/verification.md'],
  'standard-ui-audit': [
    'references/checklist.md',
    'references/coordination.md',
    'references/independent.md',
    'references/report.md',
    'scripts/audit-report.mjs',
    'scripts/audit-report.test.mjs',
    'scripts/desktop-lease.mjs',
    'scripts/desktop-lease.test.mjs',
  ],
  'standard-docs': ['references/readme.md'],
  'standard-release': ['references/targets.md'],
};
export const names = Object.keys(contents);
export const common = names.flatMap((name) =>
  contents[name].filter((file) => !file.endsWith('.md')).map((file) => name + '/' + file),
);

export function check(value, message) {
  if (!value) throw new Error(message);
}

function list(folder, prefix = '') {
  const files = [];
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const file = prefix + entry.name;
    check(!entry.isSymbolicLink(), 'Unexpected link in source: ' + file);
    if (entry.isDirectory()) files.push(...list(resolve(folder, entry.name), file + '/'));
    else {
      check(entry.isFile(), 'Unexpected special file: ' + file);
      files.push(file);
    }
  }
  return files;
}

export function read(file) {
  return readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
}

export function checkLinks(file, text, base, targets) {
  let count = 0;
  const prose = text.replace(/^```[^\n]*\n[\s\S]*?^```\s*$/gm, '');
  for (const [, link] of prose.matchAll(/!?\[[^\]]*\]\(([^)]+)\)/g)) {
    if (/^(https?:|mailto:|#)/i.test(link)) continue;
    const target = decodeURIComponent(link.split('#')[0]);
    const local = relative(base, resolve(dirname(file), target))
      .split(sep)
      .join('/');
    check(
      !isAbsolute(target) && !local.startsWith('../') && targets.has(local),
      'Missing or external local link: ' + file + ' -> ' + link,
    );
    count++;
  }
  return count;
}

export function checkSkill(folder, name, syntax = true) {
  check(names.includes(name), 'Unknown skill: ' + name);
  check(lstatSync(folder).isDirectory(), 'Invalid source directory: ' + folder);
  const files = new Set(list(folder));
  const expected = ['SKILL.md', 'agents/openai.yaml', ...contents[name]];
  for (const file of expected) check(files.has(file), name + ' missing ' + file);
  for (const file of files) check(expected.includes(file), name + ' unexpected file ' + file);
  let links = 0;
  for (const file of files) {
    const absolute = resolve(folder, file);
    const body = read(absolute);
    check(!body.startsWith('\uFEFF') && !body.includes('\uFFFD'), 'Invalid UTF-8: ' + absolute);
    check(
      !/[A-Za-z]:[\\/]Users[\\/]|[A-Za-z]:[\\/]Projects[\\/]/i.test(body),
      'Machine path: ' + absolute,
    );
    if (/\.md$|\.yaml$|\.html$|\.json$|^web\//.test(file)) {
      check(
        !/uni-your-app|uniyourapp|uni-elegant-engineering|\bui-check\b/i.test(body),
        'Inactive skill name in public material: ' + absolute,
      );
    }
    if (file === 'SKILL.md') {
      const front = body.match(/^---\n([\s\S]*?)\n---\n/)?.[1];
      check(front?.match(/^name: (.+)$/m)?.[1] === name, 'Skill identity: ' + absolute);
      const description = front.match(/^description: (.+)$/m)?.[1];
      check(
        description && description.length <= 1026 && !/[<>]/.test(description),
        'Invalid description: ' + name,
      );
      if (name === 'standard-workflow') {
        for (const stage of names.slice(1)) check(body.includes(stage), 'Workflow omits ' + stage);
      }
    }
    if (file === 'agents/openai.yaml') {
      const short = body.match(/^\s*short_description: "(.+)"$/m)?.[1] ?? '';
      const prompt = body.match(/^\s*default_prompt: "(.+)"$/m)?.[1] ?? '';
      check([...short].length >= 25 && [...short].length <= 64, 'UI description: ' + name);
      check(
        /^  display_name: ".+"$/m.test(body) && prompt.match(/\$(standard-[a-z-]+)/)?.[1] === name,
        'UI identity: ' + name,
      );
    }
    if (file.endsWith('.md')) links += checkLinks(absolute, body, folder, files);
    if (file.endsWith('.json')) JSON.parse(body);
    if (syntax && /\.m?js$/.test(file))
      execFileSync(process.execPath, ['--input-type=module', '--check'], {
        input: body,
        stdio: ['pipe', 'ignore', 'pipe'],
        windowsHide: true,
      });
  }
  return { files: files.size, links };
}

export function verifySuite(base = root) {
  const files = new Set([
    '.gitattributes',
    '.gitignore',
    'AGENTS.md',
    'README.md',
    'README.zh-CN.md',
    'LICENSE',
    'package.json',
    'scripts/validate.mjs',
    'scripts/install.mjs',
    'scripts/sync.mjs',
    'scripts/check.mjs',
    'scripts/suite.mjs',
    'tests/suite.test.mjs',
    '.github/workflows/validate.yml',
  ]);
  let links = 0;
  for (const edition of Object.values(editions)) {
    const folder = resolve(base, edition);
    const found = readdirSync(folder).sort();
    check(
      JSON.stringify(found) === JSON.stringify([...names].sort()),
      'Unexpected skill inventory: ' + edition,
    );
    for (const name of names) {
      const stats = checkSkill(resolve(folder, name), name);
      links += stats.links;
      for (const file of ['SKILL.md', 'agents/openai.yaml', ...contents[name]])
        files.add(edition + '/' + name + '/' + file);
    }
  }
  for (const file of common) {
    check(
      read(resolve(base, editions.zh, file)) === read(resolve(base, editions.en, file)),
      'Shared file differs: ' + file,
    );
  }
  for (const file of ['README.md', 'README.zh-CN.md', 'AGENTS.md']) {
    const body = read(resolve(base, file));
    check(
      !/uni-your-app|uniyourapp|uni-elegant-engineering|\bui-check\b/i.test(body),
      'Inactive skill name: ' + file,
    );
    links += checkLinks(
      resolve(base, file),
      body,
      base,
      new Set([...files, ...Object.values(editions)]),
    );
  }
  for (const file of files) check(lstatSync(resolve(base, file)).isFile(), 'Missing file: ' + file);
  const local = new Set([
    '.git',
    'work',
    'outputs',
    'node_modules',
    '.local',
    '.standard-is-all-you-need',
    '.uni-your-app',
    '.uni-elegant-engineering',
    '.DS_Store',
    'Thumbs.db',
  ]);
  for (const entry of readdirSync(base, { withFileTypes: true })) {
    if (local.has(entry.name)) continue;
    check(!entry.isSymbolicLink(), 'Unexpected root link: ' + entry.name);
    const paths = entry.isDirectory()
      ? list(resolve(base, entry.name), entry.name + '/')
      : [entry.name];
    for (const file of paths) check(files.has(file), 'Unexpected public file: ' + file);
  }
  return { skills: names.length, editions: Object.keys(editions).length, files: files.size, links };
}
