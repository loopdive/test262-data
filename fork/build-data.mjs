// Turns a results folder in the format of controller/generate.js into the files the site reads.
// Usage: node build-data.mjs <results folder> <output folder>
// A run.json in the results folder marks them as our own run instead of the ones published by test262.fyi:
// { js2Commit, test262Revision, runUrl, partial, files }. Its history is used too, without the sampled runs.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const [source, out] = process.argv.slice(2);
if (!out) throw new Error('usage: build-data.mjs <results folder> <output folder>');
const read = path => JSON.parse(readFileSync(join(source, path), 'utf8'));
mkdirSync(out, { recursive: true });

const index = read('index.json');
const meta = read('meta.json');
const readIfThere = path => (existsSync(join(source, path)) ? read(path) : undefined);
const rawHistory = readIfThere('history.json') ?? {};
const ownRun = readIfThere('run.json');
const times = readIfThere('times.json');
const engines = Object.keys(index.engines);
const counts = node => ({ total: node.total, pass: engines.map(e => node.engines[e] ?? 0) });

// tests.json: one record per folder, [folder, { test: mask of the engines that fail it }].
const folders = [];
let testCount = 0;
const walk = path => {
  const tests = Object.create(null); // a test is named __proto__
  for (const [name, node] of Object.entries(read(`${path}.json`).files)) {
    if (!name.endsWith('.js')) { walk(name); continue; }
    if (node.total !== 1) throw new Error(`${name}: expected a single test, got ${node.total}`);
    let mask = 0;
    engines.forEach((e, i) => { if (!node.engines[e]) mask |= 1 << i; });
    tests[name.slice(path.length + 1, -3)] = mask;
    testCount++;
  }
  if (Object.keys(tests).length) folders.push([path, tests]);
};
const areas = Object.keys(index.files);
for (const area of areas) if (existsSync(join(source, `${area}.json`))) walk(area);
if (testCount !== index.total) throw new Error(`found ${testCount} tests, index.json says ${index.total}`);

// history.json: pass counts per engine and day. A day on which an engine passes almost nothing, or
// far less than it did both before and after, is a run that broke, not a score. It becomes null.
// Runs over a sample of the tests can't be compared with full runs, so they are not in the chart.
const largest = Math.max(...Object.values(rawHistory).map(day => day.total));
const days = Object.keys(rawHistory).sort().filter(day => !ownRun || rawHistory[day].total > largest * 0.9);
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
  ownRun,
  times,
  generatedAt: meta.times.generatedAt,
  system: meta.times.system,
  revision: meta.test262.revision,
  engines: engines.map(id => ({ id, version: meta.engines[id], ms: Math.round(meta.times.timeTaken[id]) })),
  ...counts(index),
  areas: areas.map(name => ({ name, ...counts(index.files[name]) })),
  // a sample may hold no test of an edition or a feature
  editions: Object.entries(meta.editions).filter(([, node]) => node.total)
    .sort(([a], [b]) => (a === 'undefined') - (b === 'undefined') || a - b)
    .map(([n, node]) => ({ name: editionYear(n), ...counts(node) })),
  features: Object.entries(meta.features).filter(([, f]) => f.total).map(([feature, f]) => ({
    feature,
    ...(f.proposal && { name: f.proposal.name ?? feature, stage: f.proposal.stage ?? 0, link: f.proposal.link, about: f.proposal.description ?? '' }),
    ...counts(f),
  })),
};

writeFileSync(join(out, 'summary.json'), JSON.stringify(summary));
writeFileSync(join(out, 'history.json'), JSON.stringify(history));
writeFileSync(join(out, 'tests.json'), '[\n' + folders.map(f => JSON.stringify(f)).join(',\n') + '\n]\n');
console.log(`${testCount} tests in ${folders.length} folders, ${days.length} days, ${dropped} broken results left out, ${summary.features.length} features`);
