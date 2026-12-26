// Installs V8 and other engines of engines.mjs into .test262-fyi, js2 from its package:
//   node fork/bench/setup.mjs <folder with js2.tgz and versions.json> <file for the installed versions> [engine ...]
// An engine that can't be installed is left out, its older results stay and the next run tries it again.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { $ } from '../../util.js';

const [ prepared, versionsFile, ...wanted ] = process.argv.slice(2);
const folder = resolve(prepared), file = resolve(versionsFile);
const newest = JSON.parse(readFileSync(join(folder, 'versions.json'), 'utf8'));
mkdirSync(join(import.meta.dirname, '../../.test262-fyi/tools'), { recursive: true });
process.chdir(join(import.meta.dirname, '../../.test262-fyi'));

/** Built from source with symbols, which an installed program doesn't have. */
const BUILT_HERE = [ 'njs', 'xs' ];
const versions = {};
// v8_... is the same program as v8
for (const engine of new Set([ 'v8', ...wanted.map(name => (name.startsWith('v8') ? 'v8' : name)) ])) {
  if (engine === 'js2') {
    $(`npm install --no-fund --no-audit --prefix tools/js2 "${folder}/js2.tgz"`);
    versions.js2 = newest.js2;
  } else {
    process.env.ENGINE_VERSION = newest[engine];
    try {
      ({ version: versions[engine] } = await (await import(`../../engines/${engine}/setup.js`)).default());
      if (BUILT_HERE.includes(engine)) $(`strip ./${engine}`);
    } catch (error) {
      if (engine === 'v8') throw error;
      console.log(`::warning::${engine} can't be installed: ${error.message.split('\n')[0]}`);
      continue;
    }
  }
  console.log(engine, versions[engine]);
}
writeFileSync(file, JSON.stringify(versions));
