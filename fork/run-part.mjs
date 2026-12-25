// Runs one engine on one part of test262 with the unchanged runner:
//   node fork/run-part.mjs <engine> <every> [part] [parts]
// The folder .test262-fyi must hold test262, and the js2 executable to run js2.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { watchMemory } from './memory.mjs';
import sample from './sample.mjs';
import { OUR_LIMIT, addTimes, startTimes } from './times.mjs';

const [ engine, every, part = 0, parts = 1 ] = process.argv.slice(2);
const root = join(import.meta.dirname, '..');
process.chdir(join(root, '.test262-fyi'));

const tests = sample(+every, +part, +parts);
console.log(`${engine}: ${tests} tests, part ${+part + 1} of ${parts}`);

startTimes();
const stopWatching = watchMemory();
const env = { ...process.env, FYI_TIME_LIMIT: OUR_LIMIT };
const [ code ] = await once(spawn('node', [ join(root, 'runner/index.js'), engine ], { stdio: 'inherit', env }), 'exit');
const large = stopWatching();
if (code === 0) {
  const results = `results/${engine}.json`;
  // the runner leaves out a file that it can't open, without a word
  const ran = Object.keys(JSON.parse(readFileSync(results, 'utf8')).passes).length;
  if (ran !== tests) throw new Error(`${engine}: ran ${ran} of ${tests} tests`);
  addTimes(results, large);
}
process.exitCode = code ?? 1;
