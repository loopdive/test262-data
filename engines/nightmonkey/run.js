import { join } from 'node:path';
import compileFirst, { programPath } from '../../fork/compile-first.mjs';
import { recordTimes, timed } from '../../fork/times.mjs';
import { $$ } from '../../util.js';

const program = programPath('nightmonkey');
const compile = (file, kind) => [ 'node', [ join(import.meta.dirname, 'compile.mjs'), file, kind, program ] ];

export default (file, module = false) => {
  if (!module) return compileFirst(file, compile(file, 'script'), [ 'wasmtime', [ 'run', '--allow-precompiled', '--invoke', 'run()', program ] ]);

  const [ result, ms ] = timed(() => $$(...compile(file, 'module'))); // runs the module too, see compile.mjs
  recordTimes(file, ms, 0);
  return result;
};
