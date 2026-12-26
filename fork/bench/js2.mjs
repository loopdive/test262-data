// Compiles a program with js2 for Wasmtime: node js2.mjs <source> <program>
// js2 is its npm package in .test262-fyi/tools/js2, see setup.mjs.
import { spawnSync } from 'node:child_process';
import { basename, dirname, join } from 'node:path';
import { renameSync } from 'node:fs';

const [ source, program ] = process.argv.slice(2);
const step = (command, args) => {
  const { status } = spawnSync(command, args, { stdio: 'inherit' });
  if (status !== 0) process.exit(status ?? 1);
};
const folder = dirname(program);
// --ir: what js2 does not support yet throws when it is reached, instead of stopping the compilation
step('node', [ '--max-old-space-size=12288', 'tools/js2/node_modules/@loopdive/js2/dist/cli.js', source, '--target', 'wasi', '-O', '--ir', '-o', folder ]);
renameSync(join(folder, `${basename(source, '.js')}.wasm`), `${program}.wasm`);
step('wasmtime', [ 'compile', `${program}.wasm`, '-o', program ]);
