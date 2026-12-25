// Runs one engine on one part of test262 with the unchanged runner:
//   node fork/run-part.mjs <engine> <every> [part] [parts]
// The folder .test262-fyi must hold test262, and the js2 executable to run js2.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { join } from 'node:path';
import * as OOMKiller from '../controller/oom-killer.js';
import sample from './sample.mjs';

const [ engine, every, part = 0, parts = 1 ] = process.argv.slice(2);
const root = join(import.meta.dirname, '..');
process.chdir(join(root, '.test262-fyi'));

console.log(`${engine}: ${sample(+every, +part, +parts)} tests, part ${+part + 1} of ${parts}`);

OOMKiller.start();
const [ code ] = await once(spawn('node', [ join(root, 'runner/index.js'), engine ], { stdio: 'inherit' }), 'exit');
OOMKiller.stop();
process.exitCode = code ?? 1;
