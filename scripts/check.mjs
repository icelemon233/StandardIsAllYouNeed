import { spawnSync } from 'node:child_process';
import { root, editions } from './suite.mjs';

const tests = [
  'tests/*.test.mjs',
  ...Object.values(editions).map((dir) => dir + '/*/scripts/*.test.mjs'),
];
for (const args of [['scripts/validate.mjs'], ['--test', ...tests]]) {
  const result = spawnSync(process.execPath, args, {
    cwd: root,
    stdio: 'inherit',
    windowsHide: true,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
