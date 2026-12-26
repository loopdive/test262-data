import { join } from 'node:path';
import compileFirst, { programPath } from '../../fork/compile-first.mjs';

const program = programPath('javy');

export default (file, module = false) => compileFirst(
  file,
  [ 'node', [ join(import.meta.dirname, 'compile.mjs'), file, module ? 'module' : 'script', program ] ],
  [ 'wasmtime', [ 'run', '--allow-precompiled', program ] ]
);
