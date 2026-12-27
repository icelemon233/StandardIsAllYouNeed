import {
  lstatSync,
  renameSync,
  writeFileSync,
  readFileSync,
  unlinkSync,
  existsSync,
} from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { editions, root, common, check } from './suite.mjs';

export function sync(language, base = root) {
  check(Object.hasOwn(editions, language), 'Specify the source edition: zh or en');
  const destination = language === 'zh' ? 'en' : 'zh';
  const changes = [];
  for (const relative of common) {
    for (const locale of [language, destination]) {
      let here = base;
      const parts = (editions[locale] + '/' + relative).split('/');
      for (const [index, part] of parts.entries()) {
        here = join(here, part);
        const stat = lstatSync(here);
        check(
          index === parts.length - 1 ? stat.isFile() : stat.isDirectory(),
          'Unsafe path: ' + here,
        );
      }
    }
    const source = join(base, editions[language], relative);
    const target = join(base, editions[destination], relative);
    const bytes = readFileSync(source);
    if (!bytes.equals(readFileSync(target))) changes.push({ target, bytes });
  }
  for (const { target, bytes } of changes) {
    const temp = target + '.' + randomUUID() + '.tmp';
    writeFileSync(temp, bytes, { flag: 'wx' });
    try {
      renameSync(temp, target);
    } finally {
      if (existsSync(temp)) unlinkSync(temp);
    }
  }
  return changes.length;
}
if (import.meta.main) console.log('Shared files updated:', sync(process.argv[2]));
