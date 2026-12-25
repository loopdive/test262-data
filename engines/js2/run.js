// Only on this branch: with the times of the test, see fork/README.md.
import { recordTimes, timed } from '../../fork/times.mjs';
import { $$ } from '../../util.js';

const TIMES = /^js2: compiled in ([\d.]+) ms, ran in ([\d.]+) ms\n/m;

export default (file, module = false) => {
  const args = [ '--prefer', 'quick-build', '--times', file ];
  if (module) args.unshift('--module');

  const [ result, ms ] = timed(() => $$('./js2', args));
  const [ , compile, run ] = TIMES.exec(result.stderr)?.map(Number) ?? []; // no such line: it did not get as far as running
  if (run === undefined) recordTimes(file, ms, 0);
    else recordTimes(file, ms - run, run, Math.max(0, ms - compile - run)); // the rest is the start of the executable
  return { ...result, stderr: result.stderr.replace(TIMES, '') };
};
