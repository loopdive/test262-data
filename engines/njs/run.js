import { timesRuns } from '../../fork/times.mjs';
import { $$ } from '../../util.js';

// only on this branch: timesRuns, see fork/README.md
export default timesRuns((file, module = false) => {
  const args = [ '-q', file ];
  if (module) args.unshift('-m');

  return $$('./njs', args);
});
