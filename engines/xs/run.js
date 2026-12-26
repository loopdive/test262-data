import { timesRuns } from '../../fork/times.mjs';
import { $$ } from '../../util.js';

// only on this branch: timesRuns, see fork/README.md
export default timesRuns((file, module = false) => {
  const args = [ file ];
  args.unshift(module ? '-m' : '-s');

  return $$('./xs', args);
});
