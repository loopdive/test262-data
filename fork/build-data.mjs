// Turns the official results of test262.fyi, and those of our own runs, into the files the site reads.
// Usage: node build-data.mjs <official results> <output folder> [our js2 results [our results of other engines]]
// The results folders have the format of controller/generate.js. Ours may be about a sample of the tests and hold three
// files more: passes.json with the result of each test, uncompiled.json with those that did not compile, and run.json
// with { files, ... } about the run, for js2 also { js2Commit, runUrl, partial }. The folder of js2 has times.json too.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const [source, out, ...ownFolders] = process.argv.slice(2);
if (!out) throw new Error('usage: build-data.mjs <official results> <output folder> [our results]');
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const read = path => json(join(source, path));
mkdirSync(out, { recursive: true });

const index = read('index.json');
const meta = read('meta.json');
const rawHistory = read('history.json');
const official = Object.keys(index.engines);

const OWN = 'js2';
const runs = ownFolders.map(folder => Object.fromEntries(['index', 'meta', 'history', 'passes', 'uncompiled', 'run'].map(name => [name, json(join(folder, `${name}.json`))])));
for (const run of runs) run.engines = Object.keys(run.passes);
const [own] = runs;
const ownEngines = runs.flatMap(run => run.engines);
const engines = [...official, ...ownEngines];
const taken = ownEngines.find(id => official.includes(id));
if (taken) throw new Error(`test262.fyi has results of ${taken} now, ours are not needed any more`);
if (own && own.meta.test262.revision !== meta.test262.revision) throw new Error(`our run has test262 ${own.meta.test262.revision}, the official results have ${meta.test262.revision}`);
if (own && !own.run.partial) for (const [feature, { total }] of Object.entries(meta.features)) {
  if (own.meta.features[feature]?.total !== total) throw new Error(`our full run has ${own.meta.features[feature]?.total} tests of ${feature}, the official results have ${total}`);
}

/** `ran` is how many of the tests each engine ran. `find` gives the same node in the results of one of our runs. */
const counts = (node, find) => ({
  total: node.total,
  pass: [...official.map(e => node.engines[e] ?? 0), ...runs.flatMap(run => run.engines.map(e => find(run)?.engines[e] ?? 0))],
  ran: [...official.map(() => node.total), ...runs.flatMap(run => run.engines.map(() => find(run)?.total ?? 0))],
});

// tests.json: one record per folder, [folder, { test: mask of the engines that fail it }].
// The bits after the last engine are for our runs: set for a test that the run does not hold.
if (engines.length + runs.length > 31) throw new Error('too many engines for the bits of a number');
const ownMask = name => {
  let mask = 0, bit = 1 << official.length;
  runs.forEach((run, i) => {
    const held = name in run.passes[run.engines[0]];
    if (!held) mask |= 1 << (engines.length + i);
    for (const e of run.engines) { if (held && !run.passes[e][name]) mask |= bit; bit <<= 1; }
  });
  return mask;
};
// How many tests of an area V8 passes, of those that each engine ran, and how many of these the engine passes too.
const REFERENCE = official.indexOf('v8');
const compared = {};
const compare = (area, mask) => {
  if (mask >> REFERENCE & 1) return;
  const { v8, withV8 } = compared[area] ??= { v8: engines.map(() => 0), withV8: engines.map(() => 0) };
  engines.forEach((e, i) => {
    const run = runs.findIndex(({ engines }) => engines.includes(e));
    if (run >= 0 && mask >> (engines.length + run) & 1) return;
    v8[i]++;
    if (!(mask >> i & 1)) withV8[i]++;
  });
};
let ownCount = 0;
const folders = [];
let testCount = 0;
const walk = path => {
  const tests = Object.create(null); // a test is named __proto__
  for (const [name, node] of Object.entries(read(`${path}.json`).files)) {
    if (!name.endsWith('.js')) { walk(name); continue; }
    if (node.total !== 1) throw new Error(`${name}: expected a single test, got ${node.total}`);
    let mask = ownMask(name);
    if (own && !(mask >> engines.length & 1)) ownCount++;
    official.forEach((e, i) => { if (!node.engines[e]) mask |= 1 << i; });
    compare(path.split('/')[0], mask);
    tests[name.slice(path.length + 1, -3)] = mask;
    testCount++;
  }
  if (Object.keys(tests).length) folders.push([path, tests]);
};
const areas = Object.keys(index.files);
for (const area of areas) if (existsSync(join(source, `${area}.json`))) walk(area);
if (testCount !== index.total) throw new Error(`found ${testCount} tests, index.json says ${index.total}`);
if (own && ownCount !== own.index.total) throw new Error(`only ${ownCount} of our ${own.index.total} tests are in the official results`);

// history.json: pass counts per engine and day. A day on which an engine passes almost nothing, or
// far less than it did both before and after, is a run that broke, not a score. It becomes null.
// Our own history holds only full runs, each under the day of the official results that it was compared with.
for (const [day, { [OWN]: pass }] of Object.entries(own?.history ?? {})) if (rawHistory[day]) rawHistory[day][OWN] = pass;
const days = Object.keys(rawHistory).sort();
const notEngines = new Set(['time', 'total', 'versions', 'test262']);
const everSeen = [...new Set(days.flatMap(d => Object.keys(rawHistory[d])))].filter(k => !notEngines.has(k));
let dropped = 0;
const series = {};
for (const e of everSeen) {
  const rate = days.map(d => (rawHistory[d][e] ?? 0) / rawHistory[d].total);
  const bestBefore = [], bestAfter = [];
  for (let i = 0, best = 0; i < days.length; i++) { bestBefore[i] = best; best = Math.max(best, rate[i]); }
  for (let i = days.length - 1, best = 0; i >= 0; i--) { bestAfter[i] = best; best = Math.max(best, rate[i]); }
  series[e] = days.map((d, i) => {
    const value = rawHistory[d][e];
    if (value === undefined) return null;
    if (rate[i] < 0.001 || rate[i] < 0.75 * Math.min(bestBefore[i], bestAfter[i])) { dropped++; return null; }
    return value;
  });
}
const history = { days, totals: days.map(d => rawHistory[d].total), dropped, series };

const editionYear = n => (n === 'undefined' ? 'ESNext' : n <= 6 ? (n === '5' ? 'ES5' : 'ES2015') : `ES${+n + 2009}`);
const summary = {
  // the runs in the order of their bits in tests.json
  runs: runs.map(run => ({ ...run.run, ids: run.engines, generatedAt: run.meta.times.generatedAt, system: run.meta.times.system })),
  times: own && json(join(ownFolders[0], 'times.json')),
  generatedAt: meta.times.generatedAt,
  system: meta.times.system,
  revision: meta.test262.revision,
  engines: [...official.map(id => ({ id, version: meta.engines[id] })), ...runs.flatMap(run => run.engines.map(id => ({ id, version: run.meta.engines[id] })))],
  ...counts(index, run => run.index),
  areas: areas.map(name => ({
    name,
    uncompiled: [...official.map(() => 0), ...runs.flatMap(run => run.engines.map(e => run.uncompiled[e].filter(test => test.startsWith(`${name}/`)).length))],
    ...counts(index.files[name], run => run.index.files[name]), ...compared[name],
  })),
  editions: Object.entries(meta.editions).filter(([, node]) => node.total)
    .sort(([a], [b]) => (a === 'undefined') - (b === 'undefined') || a - b)
    .map(([n, node]) => ({ name: editionYear(n), ...counts(node, run => run.meta.editions[n]) })),
  features: Object.entries(meta.features).filter(([, f]) => f.total).map(([feature, f]) => ({
    feature,
    ...(f.proposal && { name: f.proposal.name ?? feature, stage: f.proposal.stage ?? 0, link: f.proposal.link, about: f.proposal.description ?? '' }),
    ...counts(f, run => run.meta.features[feature]),
  })),
};

writeFileSync(join(out, 'summary.json'), JSON.stringify(summary));
writeFileSync(join(out, 'history.json'), JSON.stringify(history));
writeFileSync(join(out, 'tests.json'), '[\n' + folders.map(f => JSON.stringify(f)).join(',\n') + '\n]\n');
console.log(`${testCount} tests in ${folders.length} folders, ${days.length} days, ${dropped} broken results left out, ${summary.features.length} features`);
