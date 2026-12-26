// Installs the newest version of every engine of engines.mjs into .test262-fyi, except js2, whose package must be there:
//   node fork/bench/setup.mjs <js2 package.tgz> <versions.json>
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { $ } from '../../util.js';
import engines from './engines.mjs';

const [ js2, versionsFile ] = process.argv.slice(2).map(path => resolve(path));
const root = join(import.meta.dirname, '../..');
mkdirSync(join(root, '.test262-fyi/tools'), { recursive: true });
process.chdir(join(root, '.test262-fyi'));

const fromGithub = { javy: 'bytecodealliance/javy', tsn: 'typenoon/tsn' };
const versions = {};
for (const engine of Object.keys(engines)) {
  if (/^v8_/.test(engine)) continue; // the same program as v8
  if (engine === 'js2') {
    $(`npm install --no-fund --no-audit --prefix tools/js2 "${js2}"`);
    versions.js2 = $('tools/js2/node_modules/.bin/js2 --version').trim();
  } else {
    process.env.ENGINE_VERSION = engine in fromGithub ? $(`gh api repos/${fromGithub[engine]}/releases/latest --jq .tag_name`).trim().replace(/^v/, '') : '';
    ({ version: versions[engine] } = await (await import(`../../engines/${engine}/setup.js`)).default());
  }
  console.log(engine, versions[engine]);
}
versions.wasmtime = $('wasmtime --version').trim().split(' ')[1];
writeFileSync(versionsFile, JSON.stringify(versions));
