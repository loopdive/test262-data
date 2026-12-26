// For engines that compile a test to a program first: does both steps and times them.
import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { recordTimes, timed } from './times.mjs';
import { $$ } from '../util.js';

const folder = join(tmpdir(), 'test262/test'); // memory.mjs watches programs in a folder of this name
mkdirSync(folder, { recursive: true });

/** The path of a program that belongs to this process, which every test overwrites. */
export const programPath = name => join(folder, `${process.pid}-${name}`);

/**
 * `compile` and `run` are commands: [ program, arguments ]. `invalid` recognizes in the output of a failed compilation
 * that the test is not valid JavaScript, for a compiler that does not say SyntaxError as test262 expects.
 */
export default (file, compile, run, invalid) => {
  const [ compiled, compileMs ] = timed(() => $$(...compile));
  if (compiled.error) {
    recordTimes(file, compileMs, 0);
    if (invalid?.test(compiled.stdout + compiled.stderr)) compiled.stderr += '\nSyntaxError';
    return compiled;
  }

  const [ result, runMs ] = timed(() => $$(...run));
  recordTimes(file, compileMs, runMs);
  return result; // without what the compiler printed: a warning is not an error of the test
};
