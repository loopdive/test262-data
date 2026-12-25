// Leaves only a part of test262 on disk, because the runner always runs every test that it finds.
import { readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { $ } from '../util.js';

const tests = 'test262/test';

/** Keeps every `every`-th test, and of those the ones of part `part` of `parts`. Returns how many are left. */
export default (every, part = 0, parts = 1) => {
  $('git -C test262 checkout -q -- test'); // what an earlier call removed
  const files = readdirSync(tests, { recursive: true })
    .filter(file => file.endsWith('.js') && !file.includes('_FIXTURE'))
    .sort();

  let kept = 0;
  files.forEach((file, i) => {
    if (i % every === 0 && (i / every) % parts === part) kept++;
      else rmSync(join(tests, file));
  });

  return kept;
};
