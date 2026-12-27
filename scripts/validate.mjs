import { realpathSync, existsSync } from 'node:fs';
import { basename, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { verifySuite, checkSkill, root, check } from './suite.mjs';

try {
  const args = process.argv.slice(2);
  if (args.length) {
    check(
      args.length === 2 && args[0] === '--package',
      'Usage: node scripts/validate.mjs [--package <directory>]',
    );
    const dir = realpathSync(args[1]);
    console.log(basename(dir), checkSkill(dir, basename(dir)));
  } else {
    const stats = verifySuite();
    if (existsSync(join(root, '.git'))) {
      const tracked = execFileSync('git', ['-C', root, 'ls-files', '-z'], {
        encoding: 'utf8',
        windowsHide: true,
      });
      check(
        !tracked
          .split('\0')
          .some((file) =>
            /(^|\/)(\.local|\.standard-is-all-you-need|\.uni-your-app|\.uni-elegant-engineering|work|outputs|node_modules)\//.test(
              file,
            ),
          ),
        'Private or generated material is tracked.',
      );
    }
    console.log('Validated', stats);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
