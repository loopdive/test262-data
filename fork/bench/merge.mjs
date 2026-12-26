// Joins new measurements with the newest ones of the engines that did not change:
//   node fork/bench/merge.mjs <folder with plan.json and versions.json> <folder with the measurements> <programs.json> <address of the run>
// programs.json is read, if it is there, and written.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import engines from './engines.mjs';

const [ prepared, measured, file, runUrl ] = process.argv.slice(2);
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const plan = json(join(prepared, 'plan.json')), { wasmtime } = json(join(prepared, 'versions.json'));
const newest = existsSync(file) ? json(file).programs : [];
const measuredAt = Date.now();

const results = Object.fromEntries(readdirSync(measured, { recursive: true }).filter(x => x.endsWith('.json') && !x.endsWith('versions.json'))
  .map(x => json(join(measured, x))).map(x => [ x.program, x ]));
const versions = Object.fromEntries(readdirSync(measured, { recursive: true }).filter(x => x.endsWith('versions.json'))
  .flatMap(x => Object.entries(json(join(measured, x)))));

const programs = Object.keys(plan).map(program => {
  const had = newest.find(x => x.program === program), now = results[program];
  if (!now) return had; // nothing changed, or its job failed and the next run tries again

  // V8 runs along with every engine. What each is compared with is V8 on the same machine.
  const { start, load, work, memory } = now.engines.v8;
  const fresh = Object.fromEntries(Object.entries(now.engines).map(([ name, result ]) => [ name, {
    ...result, version: versions[name.startsWith('v8') ? 'v8' : name], key: plan[program][name] ?? had?.engines[name]?.key,
    v8: { start, load, work, memory }, system: now.system, measuredAt, runUrl,
  } ]));
  const all = { ...had?.engines, ...fresh };
  return { program, source: now.source, engines: Object.fromEntries(Object.keys(engines).filter(name => name in all).map(name => [ name, all[name] ])) };
}).filter(Boolean);
writeFileSync(file, JSON.stringify({ generatedAt: measuredAt, wasmtime, programs }));
