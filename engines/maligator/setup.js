import { mkdirSync, writeFileSync } from 'node:fs';
import npmEngine from '../../fork/npm-engine.mjs';
import { $ } from '../../util.js';

const project = 'tools/maligator/project';
// all of the language, of which Maligator leaves out parts unless a program asks for them
const config = { engine: { primordials: 'mutable', eval: true, realms: true, temporal: true, intl: { enabled: true } } };

export default async () => {
  const about = npmEngine('maligator', '@maligator/cli', 'alpha')();
  mkdirSync(project, { recursive: true });
  writeFileSync(`${project}/package.json`, '{ "name": "tests", "private": true }');
  writeFileSync(`${project}/maligator.build.ts`, `export default ${JSON.stringify(config)};\n`);
  // builds the runtime for this configuration once, which takes minutes, so that the tests find it
  writeFileSync(`${project}/first.js`, 'console.log(1);\n');
  $(`node ${import.meta.dirname}/compile.mjs ${project}/first.js ${project}/first`);
  return about;
};
