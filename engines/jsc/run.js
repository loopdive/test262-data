import { timesRuns } from '../../fork/times.mjs';
import { $$ } from '../../util.js';

const env = process.platform === 'linux'
  ? { LD_LIBRARY_PATH: './jsc/lib' }
  : {
      DYLD_FRAMEWORK_PATH: './jsc/Release',
      DYLD_LIBRARY_PATH: './jsc/Release'
    };

// The Linux build comes with its own C library, which works only with the loader beside it.
const linux = process.platform === 'linux';
const bin = linux ? './jsc/lib/ld-linux-x86-64.so.2' : './jsc/Release/jsc';
const first = linux ? [ './jsc/bin/jsc' ] : [];

let experimentalArgs = null;
const getExperimentalArgs = () => {
  experimentalArgs = [];

  const help = $$(bin, [ ...first, '--options' ], env).stderr.split('\n');
  let ignore = true;
  for (const x of help) {
    if (ignore) {
      if (x.includes('useAllocationProfiling')) ignore = false;
      continue;
    }

    if (x.startsWith('   use') && x.includes('=false') && x.includes(' ... ')) {
      if (x.includes('Wasm')) continue;
      experimentalArgs.push(`--${x.split(' ')[3].replace('=false', '=true')}`);
    }
  }

  return experimentalArgs;
};

// only on this branch: timesRuns, see fork/README.md
export default timesRuns((file, module = false, experimental = false) => {
  const args = [ file ];
  if (module) args.unshift('-m');
  if (experimental) args.unshift(...(experimentalArgs ?? getExperimentalArgs()));

  return $$(bin, [ ...first, ...args ], env);
});
