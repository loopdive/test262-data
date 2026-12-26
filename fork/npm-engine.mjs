// The setup of an engine that comes from npm.
import { $ } from '../util.js';

/** Installs the newest version, or the one in ENGINE_VERSION, into tools/<engine>. */
export default (engine, name) => () => {
  $(`npm install --no-fund --no-audit --prefix tools/${engine} ${name}@${process.env.ENGINE_VERSION || 'latest'}`);
  return { version: JSON.parse($(`npm ls --json --prefix tools/${engine} ${name}`)).dependencies[name].version };
};
