// How long each test compiled and ran. The engines' run.js files record it while the unchanged runner runs.
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';

const LOG = 'times.jsonl';
const TESTS = 'test262/test/';
/** The time that test262.fyi gives a test, in ms. */
const THEIR_LIMIT = 10_000;
/** What our runs give each step of a test instead. */
export const OUR_LIMIT = 120_000;

export const startTimes = () => writeFileSync(LOG, '');

/** One run of a test, in ms. `compile` is null for an engine that compiles while it runs. */
export const recordTimes = (path, compile, run) =>
  appendFileSync(LOG, JSON.stringify([ path.slice(TESTS.length), compile, run ]) + '\n');

/** Calls `f` and answers its result and how many ms it took. */
export const timed = f => {
  const start = performance.now();
  const result = f();
  return [ result, performance.now() - start ];
};

const mean = values => values.reduce((a, b) => a + b, 0) / values.length;
const median = values => [ ...values ].sort((a, b) => a - b)[values.length >> 1];

/** Adds to a results file: `times`, for each test [ compile, run, the longest run in all ], and the tests over 1 GB. */
export const addTimes = (resultsFile, large) => {
  const runs = {};
  for (const line of readFileSync(LOG, 'utf8').split('\n').filter(Boolean)) {
    const [ file, compile, run ] = JSON.parse(line);
    (runs[file] ??= []).push([ compile, run ]);
  }

  const times = {};
  for (const [ file, all ] of Object.entries(runs)) { // most tests run twice, sloppy and strict
    times[file] = [
      all[0][0] === null ? null : Math.round(mean(all.map(([ compile ]) => compile))),
      +mean(all.map(([ , run ]) => run)).toFixed(1),
      Math.round(Math.max(...all.map(([ compile, run ]) => compile + run)))
    ];
  }
  writeFileSync(resultsFile, JSON.stringify({ ...JSON.parse(readFileSync(resultsFile, 'utf8')), times, large }));
};

/** What the page shows. The engines are compared over the tests that all of them pass. */
export const compareTimes = (results, times) => {
  const engines = Object.keys(times);
  const passing = engine => Object.entries(results[`${engine}.json`].passes).filter(([ , pass ]) => pass).map(([ file ]) => file);
  const files = passing(engines[0]).filter(file => engines.every(engine => results[`${engine}.json`].passes[file]));

  const describe = engine => {
    const { seconds, large } = times[engine];
    const over = (list, f) => ({ median: median(list.map(f)), mean: mean(list.map(f)) });
    const both = file => seconds[file][0] + seconds[file][1];
    const passed = passing(engine);
    return {
      compile: seconds[files[0]][0] === null ? null : over(files, file => seconds[file][0]),
      run: over(files, file => seconds[file][1]),
      both: over(files, both),
      withinLimits: passed.filter(file => seconds[file][2] <= THEIR_LIMIT && !large.includes(file)).length,
      slowest: passed.sort((a, b) => both(b) - both(a)).slice(0, 20).map(file => [ file, seconds[file][0], seconds[file][1] ])
    };
  };
  return { files: files.length, engines: Object.fromEntries(engines.map(engine => [ engine, describe(engine) ])) };
};
