// Joins the results of all parts and builds the page in .test262-fyi/page. The figures of the engines that test262.fyi
// has are the official ones in .test262-fyi/official, a checkout of the branch gh-pages of test262-fyi/data. Of our
// own runs of V8 and Porffor, the page shows only the times.
//   node fork/publish.mjs <parts> <every> <run.json as text> [address of the published page] [sampled]
// <parts> holds <part>/<engine>.json of js2, and of V8 and Porffor unless <sampled> has them. Beside each may be a
// reference.json, V8's results of the same tests on the same machine. <sampled> holds, for each of the other engines that we run,
// <engine>/about.json (from .github/workflows/engines.yml) and <engine>/<part>/<engine>.json.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import sample from './sample.mjs';
import { compareTimes, withinLimits } from './times.mjs';

const [ partsFolder, every, about, published, sampledFolder ] = process.argv.slice(2);
const root = join(import.meta.dirname, '..');
const parts = resolve(partsFolder), sampled = sampledFolder && resolve(sampledFolder);
process.chdir(join(root, '.test262-fyi'));

const node = (script, args = [], env = {}) => {
  const { status } = spawnSync('node', [ join(root, script), ...args ], { stdio: 'inherit', env: { ...process.env, ...env } });
  if (status !== 0) throw new Error(`${script} failed`);
};
const json = file => JSON.parse(readFileSync(file, 'utf8'));

// About 98 % and 96 % on test262.fyi (2026-12-24). A much lower share is a fault of our setup, not of the engine.
const LOWEST_SHARE = { 'v8.json': 0.93, 'porffor.json': 0.9 };

const times = {}, references = {};
/** The joined results in a folder: { '<engine>.json': { passes, time, version } }. Adds to `times` and `references`. */
const joinParts = folder => {
  const results = {};
  for (const file of readdirSync(folder, { recursive: true }).filter(x => x.endsWith('.json') && !x.endsWith('about.json'))) {
    const engine = file.split('/').pop();
    const { passes, time, times: seconds, large, measured, ...meta } = json(join(folder, file));
    if (engine === 'reference.json') {
      const beside = readdirSync(join(folder, dirname(file))).find(x => x.endsWith('.json') && x !== engine).replace('.json', '');
      Object.assign(references[beside] ??= {}, seconds);
      continue;
    }
    results[engine] ??= { ...meta, passes: {}, time: 0 };
    Object.assign(results[engine].passes, passes);
    results[engine].time += time;
    const own = times[engine.replace('.json', '')] ??= { seconds: {}, large: [], measured: [] };
    Object.assign(own.seconds, seconds);
    own.large.push(...large);
    if (measured) own.measured.push(measured);
  }
  return results;
};

/** Writes what the unchanged generator makes of some results into `folder`, with the results of each test. */
const generate = (results, folder, run) => {
  rmSync('results', { recursive: true, force: true });
  mkdirSync('results');
  // every engine under the same limits as at test262.fyi, although our runs go on for longer
  results = Object.fromEntries(Object.entries(results).map(([ file, result ]) => [ file, withinLimits(result, times[file.replace('.json', '')]) ]));
  for (const [ file, result ] of Object.entries(results)) writeFileSync(join('results', file), JSON.stringify(result));
  rmSync('deploy', { recursive: true, force: true });
  node('controller/generate.js', [], { FYI_HISTORY_URL: 'data:application/json,{}' });
  writeFileSync('deploy/passes.json', JSON.stringify(Object.fromEntries(Object.entries(results).map(([ file, { passes } ]) => [ file.replace('.json', ''), passes ]))));
  // a test that failed without a time for running was not compiled
  writeFileSync('deploy/uncompiled.json', JSON.stringify(Object.fromEntries(Object.entries(results).map(([ file, { passes } ]) => {
    const { seconds } = times[file.replace('.json', '')];
    return [ file.replace('.json', ''), Object.keys(passes).filter(test => !passes[test] && seconds[test]?.[1] === 0) ];
  }))));
  writeFileSync('deploy/run.json', JSON.stringify(run));
  rmSync('deploy/CNAME');
  rmSync(folder, { recursive: true, force: true });
  renameSync('deploy', folder);
};

const files = sample(+every);
const results = joinParts(parts);
for (const engine in results) {
  const count = Object.keys(results[engine].passes).length;
  if (count !== files) throw new Error(`${engine}: ${count} results for ${files} tests, a part is missing`);
  const passed = Object.values(results[engine].passes).filter(Boolean).length;
  if (passed / count < (LOWEST_SHARE[engine] ?? 0)) throw new Error(`${engine}: only ${passed} of ${count} pass, not published`);
}

// history of our own earlier full runs, empty before the first one
let history = {};
if (published) {
  const response = await fetch(`${published}/data/history.json`);
  if (response.ok) history = await response.json();
    else if (response.status !== 404) throw new Error(`could not read the published history: ${response.status}`);
}

const partial = +every !== 1;
generate({ 'js2.json': results['js2.json'] }, 'own', { ...JSON.parse(about), every: +every, partial, files });
// under the day of the official results, so that the chart has both on the same day
if (!partial) {
  const [ now ] = Object.values(json('own/history.json'));
  history[Object.keys(json('official/history.json')).sort().at(-1)] = now;
  // the same version on another day is the same run, whose results may count in another way now
  for (const day of Object.values(history)) if (day.versions.js2 === now.versions.js2 && day.test262 === now.test262) day.js2 = now.js2;
}
writeFileSync('own/history.json', JSON.stringify(history));

let extra = []; // the engines that test262.fyi does not have
const engines = sampled && existsSync(sampled) ? readdirSync(sampled) : [];
if (engines.length) {
  const abouts = Object.fromEntries(engines.map(engine => [ engine, json(join(sampled, engine, 'about.json')) ]));
  for (const engine of engines) { // in place of what the parts hold
    delete results[`${engine}.json`];
    delete times[engine];
  }
  const [ { every: everyNth } ] = Object.values(abouts);
  if (Object.values(abouts).some(x => x.every !== everyNth)) throw new Error('the engines ran different samples');
  const more = joinParts(sampled);
  const held = sample(everyNth); // the generator counts the tests that are there
  // test262 may have changed since: a test that is new since then has no result, one that is gone is left out
  const there = new Set(readdirSync('test262/test', { recursive: true }));
  for (const result of Object.values(more)) result.passes = Object.fromEntries(Object.entries(result.passes).filter(([ file ]) => there.has(file)));

  // Of the engines that test262.fyi has, only the times are shown. A share far below the official one is a fault of our setup.
  const official = json('official/index.json');
  for (const file of Object.keys(more)) {
    const engine = file.replace('.json', '');
    if (!(engine in official.engines)) continue;
    const share = Object.values(more[file].passes).filter(Boolean).length / Object.keys(more[file].passes).length;
    if (share > 0.9 * official.engines[engine] / official.total) results[file] = more[file];
      else {
        console.error(`${engine}: passes only ${(100 * share).toFixed(1)} %, its times are left out`);
        delete times[engine];
      }
    delete more[file];
  }

  extra = Object.keys(more).map(file => file.replace('.json', ''));
  if (extra.length) generate(more, 'sampled', { every: everyNth, files: held, engines: Object.fromEntries(extra.map(engine => [ engine, abouts[engine] ])) });
  Object.assign(results, more);
}
writeFileSync('own/times.json', JSON.stringify(compareTimes(results, times, references)));

sample(1); // all tests are there again

rmSync('page', { recursive: true, force: true });
cpSync(join(root, 'site'), 'page', { recursive: true });
renameSync('own', 'page/data');
if (extra.length) renameSync('sampled', 'page/data/sampled');
node('fork/build-data.mjs', [ 'official', 'page/view', 'page/data', ...(extra.length ? [ 'page/data/sampled' ] : []) ]);
