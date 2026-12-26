// Compiles a test with ComponentizeJS and NightMonkey: node compile.mjs <test> <script, module or packages> <program>
// ComponentizeJS runs the top level of a file while it compiles, and NightMonkey compiles the functions that are there
// afterwards. So that the code of a script is compiled at all, it becomes a function that the program calls. A module
// can't be put into a function: it runs during the compilation, and there is no program to call. A bundle of fork/bench
// loads its packages during the compilation, as ComponentizeJS intends it, and leaves a function for the work.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [ test, kind, program ] = process.argv.slice(2);
const { componentize } = await import(pathToFileURL(resolve('tools/nightmonkey/node_modules/@bytecodealliance/componentize-js/src/componentize.js')));

const options = { worldName: 'test', disableFeatures: [ 'http', 'fetch-event' ], enableNightmonkey: true };
const source = kind === 'module' ? '' : readFileSync(test, 'utf8');
const build = kind === 'module'
  ? () => componentize({ ...options, sourcePath: resolve(test), witWorld: 'package test:test; world test {}' })
  : () => componentize(`
      ${kind === 'packages' ? `globalThis.onlyLoad = true;\n${source}\nconst start = globalThis.program;` : `const start = (0, eval)(${JSON.stringify(`(function () {${source}\n})`)});`}
      export async function run() {
        try {
          await start.call(globalThis);
          await new Promise(resolve => setTimeout(resolve)); // the promises of the test
        } catch (error) {
          console.log('Uncaught ' + (error && error.name ? error.name + ': ' + error.message : 'error ' + String(error)));
        }
      }`, { ...options, witWorld: 'package test:test; world test { export run: func(); }' });

try {
  const { component } = await build();
  if (kind !== 'module') {
    const wasm = `${program}.wasm`;
    writeFileSync(wasm, component);
    process.exitCode = spawnSync('wasmtime', [ 'compile', wasm, '-o', program ], { stdio: 'inherit' }).status ?? 1;
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
