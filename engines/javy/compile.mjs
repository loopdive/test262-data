// Compiles a test with Javy: node compile.mjs <test> <script or module> <program>
// Javy takes every file as a module. A script is handed to QuickJS as one, so that it need not be strict.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const [ test, kind, program ] = process.argv.slice(2);
const wasm = `${program}.wasm`;

let source = test;
if (kind === 'script') {
  source = `${program}.js`;
  writeFileSync(source, `(0, eval)(${JSON.stringify(readFileSync(test, 'utf8'))});`);
}

const step = (command, args) => {
  const { status } = spawnSync(command, args, { stdio: 'inherit' });
  if (status !== 0) process.exit(status ?? 1);
};
step('./javy', [ 'build', '-J', 'event-loop=y', source, '-o', wasm ]);
step('wasmtime', [ 'compile', wasm, '-o', program ]);
