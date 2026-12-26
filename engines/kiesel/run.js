import { timesRuns } from '../../fork/times.mjs';
import { $$ } from '../../util.js';

// only on this branch: timesRuns, see fork/README.md
export default timesRuns((file, module = false) => {
  const args = [ '--print-promise-rejection-warnings=no', file ];
  if (module) args.unshift('--module');

  return $$('./kiesel', args);
});
