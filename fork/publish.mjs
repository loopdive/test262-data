// Joins the results of all parts and builds the page in .test262-fyi/page:
//   node fork/publish.mjs <folder with <part>/<engine>.json> <every> <run.json as text> [address of the published page]
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sample from './sample.mjs';
import { compareTimes } from './times.mjs';

const [ partsFolder, every, about, published ] = process.argv.slice(2);
const root = join(import.meta.dirname, '..');
const parts = resolve(partsFolder);
process.chdir(join(root, '.test262-fyi'));

const node = (script, args = [], env = {}) => {
  const { status } = spawnSync('node', [ join(root, script), ...args ], { stdio: 'inherit', env: { ...process.env, ...env } });
  if (status !== 0) throw new Error(`${script} failed`);
};
const json = file => JSON.parse(readFileSync(file, 'utf8'));

// About 98 % and 96 % on test262.fyi (2026-12-24). A much lower share is a fault of our setup, not of the engine.
const LOWEST_SHARE = { 'v8.json': 0.93, 'porffor.json': 0.9 };

const files = sample(+every);
const results = {}, times = {};
for (const file of readdirSync(parts, { recursive: true }).filter(x => x.endsWith('.json'))) {
  const engine = file.split('/').pop();
  const { passes, time, times: seconds, large, ...meta } = json(join(parts, file));
  results[engine] ??= { ...meta, passes: {}, time: 0 };
  Object.assign(results[engine].passes, passes);
  results[engine].time += time;
  const own = times[engine.replace('.json', '')] ??= { seconds: {}, large: [] };
  Object.assign(own.seconds, seconds);
  own.large.push(...large);
}

rmSync('results', { recursive: true, force: true });
mkdirSync('results');
for (const engine in results) {
  const count = Object.keys(results[engine].passes).length;
  if (count !== files) throw new Error(`${engine}: ${count} results for ${files} tests, a part is missing`);
  const passed = Object.values(results[engine].passes).filter(Boolean).length;
  if (passed / count < (LOWEST_SHARE[engine] ?? 0)) throw new Error(`${engine}: only ${passed} of ${count} pass, not published`);
  writeFileSync(join('results', engine), JSON.stringify(results[engine]));
}

// history of our own earlier full runs, empty before the first one
let history = {};
if (published) {
  const response = await fetch(`${published}/data/history.json`);
  if (response.ok) history = await response.json();
    else if (response.status !== 404) throw new Error(`could not read the published history: ${response.status}`);
}

rmSync('deploy', { recursive: true, force: true });
node('controller/generate.js', [], { FYI_HISTORY_URL: 'data:application/json,{}' });

const partial = +every !== 1;
if (!partial) Object.assign(history, json('deploy/history.json'));
writeFileSync('deploy/history.json', JSON.stringify(history));
writeFileSync('deploy/times.json', JSON.stringify(compareTimes(results, times)));
writeFileSync('deploy/run.json', JSON.stringify({ ...JSON.parse(about), partial, files }));
rmSync('deploy/CNAME');

rmSync('page', { recursive: true, force: true });
cpSync(join(root, 'site'), 'page', { recursive: true });
renameSync('deploy', 'page/data');
node('fork/build-data.mjs', [ 'page/data', 'page/view' ]);
