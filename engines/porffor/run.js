// Only on this branch: compiles and runs in two steps to time them, see fork/README.md. test262.fyi runs
// `./porf --compiler=tcc <file>`, which does both in one.
import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { recordTimes, timed } from '../../fork/times.mjs';
import { $$ } from '../../util.js';

const folder = join(tmpdir(), 'test262/test'); // fork/memory.mjs watches programs in a folder of this name
mkdirSync(folder, { recursive: true });
const program = join(folder, `porffor-${process.pid}`);

export default (file, module = false) => {
  const args = [ 'native', '--compiler=tcc', file, '-o', program ];
  if (module) args.push('--module');

  const [ compiled, compile ] = timed(() => $$('./porf', args));
  if (compiled.error) {
    recordTimes(file, compile, 0);
    return compiled;
  }

  const [ result, run ] = timed(() => $$(program, []));
  recordTimes(file, compile, run);
  return { ...result, stderr: compiled.stderr + result.stderr }; // without the progress that `native` prints
};
