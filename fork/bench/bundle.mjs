// Puts each program and its packages into one file that every engine gets: node bundle.mjs <output folder> [program ...]
// A file prints the length and a checksum of the program's result, and then three times: when its first line ran, when
// the packages were loaded, and when the work was done.
import { build } from 'esbuild';
import { mkdirSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';

const [ out, ...wanted ] = process.argv.slice(2);
const programs = join(import.meta.dirname, 'programs');
const names = wanted.length ? wanted : readdirSync(programs).map(file => basename(file, '.js'));
mkdirSync(out, { recursive: true });

const main = name => `
  import work, { rounds } from './${name}.js';
  let loaded = Date.now();
  const checksum = text => {
    let sum = 0;
    for (let i = 0; i < text.length; i++) sum = (sum * 31 + text.charCodeAt(i)) | 0;
    return text.length + ' ' + sum;
  };
  const finish = result => {
    const done = Date.now();
    console.log('result ' + checksum(String(result)));
    console.log('times ' + started + ' ' + loaded + ' ' + done);
  };
  const program = () => {
    let result;
    for (let round = 0; round < rounds; round++) result = work();
    if (result && typeof result.then === 'function') return result.then(finish);
    finish(result);
  };
  // NightMonkey loads the packages while it compiles and keeps the memory that they filled, so only the work is left
  if (globalThis.onlyLoad) globalThis.program = () => { started = loaded = Date.now(); return program(); }; else program();
`;

await Promise.all(names.map(name => build({
  stdin: { contents: main(name), resolveDir: programs, sourcefile: 'main.js' },
  bundle: true, format: 'iife', target: 'es2022', platform: 'browser', legalComments: 'none', charset: 'utf8',
  define: { 'process.env.NODE_ENV': '"production"', 'process.env': '{}' },
  // no engine here is a browser or Node.js
  alias: { 'node:path': 'path-browserify' }, // for ESLint
  banner: { js: 'var started = Date.now();' },
  outfile: join(out, `${name}.js`),
})));
