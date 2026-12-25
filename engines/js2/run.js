// Only on this branch: with the times of the test, see fork/README.md.
import { recordTimes, timed } from '../../fork/times.mjs';
import { $$ } from '../../util.js';

const TIMES = /^js2: compiled in [\d.]+ ms, ran in ([\d.]+) ms\n/m;

export default (file, module = false) => {
  const args = [ '--prefer', 'quick-build', '--times', file ];
  if (module) args.unshift('--module');

  const [ result, ms ] = timed(() => $$('./js2', args));
  const run = +(TIMES.exec(result.stderr)?.[1] ?? 0); // no such line: it did not get as far as running
  recordTimes(file, ms - run, run);
  return { ...result, stderr: result.stderr.replace(TIMES, '') };
};
