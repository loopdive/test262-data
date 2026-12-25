// Prints what an engine says on a few of the tests that it just failed, because the results only hold pass or fail:
//   node fork/show-failures.mjs <engine> [how many]
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import read from '../runner/read.js';
import { OUR_LIMIT } from './times.mjs';

process.env.FYI_TIME_LIMIT = OUR_LIMIT;
const [ engine, count = 10 ] = process.argv.slice(2);
const root = join(import.meta.dirname, '..');
process.chdir(join(root, '.test262-fyi'));

const { passes, preludes } = JSON.parse(readFileSync(`results/${engine}.json`, 'utf8'));
const { default: run } = await import(`../engines/${engine}/run.js`);
const harness = preludes ?? Object.fromEntries(readdirSync('test262/harness', { recursive: true })
  .filter(x => x.endsWith('.js')).map(x => [ x, readFileSync(`test262/harness/${x}`, 'utf8') ]));
const runtime = readFileSync(join(root, 'engines', engine, 'runtime.js'), 'utf8');

const failed = (await read('test262', harness, runtime)).filter(x => !passes[x.file] && !x.negative)
  .sort((a, b) => a.file.localeCompare(b.file));
for (let i = 0; i < Math.min(count, failed.length); i++) {
  const { file, contents, flags } = failed[Math.floor(i * failed.length / count)];
  const path = `test262/test/${file}`;
  const original = readFileSync(path);
  writeFileSync(path, contents);
  const { stdout, stderr, error } = run(path, flags.module);
  writeFileSync(path, original);
  console.log(`${file}: ${error ? 'exits with an error' : 'exits normally'}\n  ${(stdout + stderr).trim().slice(0, 300).replaceAll('\n', '\n  ') || '(no output)'}`);
}
