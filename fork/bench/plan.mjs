// Finds out what has to be measured: an engine runs a program again only if the engine, the program or the way of
// measuring changed since its newest result.
//   node fork/bench/plan.mjs <folder with the bundles> <versions.json> <newest programs.json> [all]
// versions.json holds the newest version of each engine and of Wasmtime. With `all`, everything counts as changed.
// Writes plan.json into the folder, { "<program>": { "<engine>": key } }, and prints the jobs as JSON.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import engines from './engines.mjs';

const [ folder, versionsFile, newestFile, all ] = process.argv.slice(2);
const json = file => JSON.parse(readFileSync(file, 'utf8'));
const hash = (...parts) => parts.reduce((sum, part) => sum.update(part), createHash('sha256')).digest('hex').slice(0, 16);

const versions = json(versionsFile);
const newest = !all && existsSync(newestFile) ? json(newestFile).programs : [];
const measuring = hash(...[ 'measure.mjs', 'peak.c' ].map(file => readFileSync(join(import.meta.dirname, file))));

const plan = {}, jobs = [];
for (const file of readdirSync(folder).filter(x => x.endsWith('.js')).sort()) {
  const program = file.replace('.js', '');
  const source = hash(readFileSync(join(folder, file)));
  const had = newest.find(x => x.program === program)?.engines ?? {};

  plan[program] = {};
  for (const [ name, engine ] of Object.entries(engines)) {
    const version = versions[name.split('_')[0] === 'v8' ? 'v8' : name];
    if (!version) throw new Error(`no version of ${name}`);
    const commands = [ engine.compile, engine.run ].join(); // their source, so that other options count as a change
    const key = hash(version, source, measuring, commands, engine.runtime?.includes('wasmtime') ? versions.wasmtime : '');
    if (key !== had[name]?.key) plan[program][name] = key;
  }
  const changed = Object.keys(plan[program]);
  if (changed.length) jobs.push({ program, engines: changed.join(' ') });
}
writeFileSync(join(folder, 'plan.json'), JSON.stringify(plan));
console.log(JSON.stringify(jobs));
