// How long each test compiled and ran. The engines' run.js files record it while the unchanged runner runs.
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';

const LOG = 'times.jsonl';
const TESTS = 'test262/test/';
/** The time that test262.fyi gives a test, in ms. */
const THEIR_LIMIT = 10_000;
/** What our runs give each step of a test instead. */
export const OUR_LIMIT = 120_000;

export const startTimes = () => writeFileSync(LOG, '');

/**
 * One run of a test, in ms. `compile` is null for an engine that compiles while it runs.
 * `start` is the part of `compile` in which the engine started, null if it is not known.
 */
export const recordTimes = (path, compile, run, start = null) =>
  appendFileSync(LOG, JSON.stringify([ path.slice(TESTS.length), compile, run, start ]) + '\n');

/** Calls `f` and answers its result and how many ms it took. */
export const timed = f => {
  const start = performance.now();
  const result = f();
  return [ result, performance.now() - start ];
};

/** For an engine that compiles while it runs: its `run` function with the time recorded. */
export const timesRuns = run => (file, ...rest) => {
  const [ result, ms ] = timed(() => run(file, ...rest));
  recordTimes(file, null, ms);
  return result;
};

const mean = values => values.reduce((a, b) => a + b, 0) / values.length;
const median = values => [ ...values ].sort((a, b) => a - b)[values.length >> 1];
const known = values => values.filter(value => value !== null);
const roundedMean = values => (values.length ? Math.round(mean(values)) : null);
/** Leaves out the tests without a value; null if no test has one. */
const summarize = values => (known(values).length ? { median: median(known(values)), mean: mean(known(values)) } : null);

/** Adds to a results file: `times`, for each test [ compile, run, the longest run in all, start ], the tests over 1 GB, and when and on what it ran. */
export const addTimes = (resultsFile, large) => {
  const runs = {};
  for (const line of readFileSync(LOG, 'utf8').split('\n').filter(Boolean)) {
    const [ file, ...steps ] = JSON.parse(line);
    (runs[file] ??= []).push(steps);
  }

  const times = {};
  for (const [ file, all ] of Object.entries(runs)) { // most tests run twice, sloppy and strict
    times[file] = [
      roundedMean(known(all.map(([ compile ]) => compile))),
      +mean(all.map(([ , run ]) => run)).toFixed(1),
      Math.round(Math.max(...all.map(([ compile, run ]) => compile + run))),
      roundedMean(known(all.map(([ ,, start ]) => start)))
    ];
  }
  writeFileSync(resultsFile, JSON.stringify({ ...JSON.parse(readFileSync(resultsFile, 'utf8')), times, large, measured: { at: Date.now(), system: cpus()[0].model } }));
};

/** The results of an engine as test262.fyi would count them: a test that took more than 10 s or 1 GB failed. */
export const withinLimits = (result, { seconds, large }) => {
  const over = new Set(large);
  return { ...result, passes: Object.fromEntries(Object.entries(result.passes).map(([ file, passed ]) => [ file, passed && (seconds[file]?.[2] ?? 0) <= THEIR_LIMIT && !over.has(file) ])) };
};

const REFERENCE = 'v8';

/**
 * What the page shows. Each engine is compared with V8 over the tests that both pass, among those that every engine ran:
 * a common set for all would shrink with every engine that passes little. `v8` is V8's median over the same tests, on
 * the same machine if `references` has it.
 */
export const compareTimes = (results, times, references) => {
  const engines = Object.keys(times);
  const passesOf = engine => results[`${engine}.json`].passes;
  const files = Object.keys(passesOf(REFERENCE)).filter(file => engines.every(engine => file in passesOf(engine)));

  const describe = engine => {
    const { seconds, measured } = times[engine], passes = passesOf(engine);
    const reference = references[engine] ?? times[REFERENCE].seconds;
    const common = files.filter(file => passes[file] && passesOf(REFERENCE)[file] && file in reference);
    const over = f => summarize(common.map(f));
    const both = file => seconds[file][0] + seconds[file][1];
    const passed = Object.keys(passes).filter(file => passes[file]);
    return {
      version: results[`${engine}.json`].version,
      files: common.length,
      // the parts of a run may have been on different machines; empty for a run from before this was recorded
      measured: { at: Math.max(...measured.map(x => x.at)), systems: [ ...new Set(measured.map(x => x.system)) ] },
      start: over(file => seconds[file][3]),
      total: over(both),
      compile: over(file => seconds[file][0]),
      run: over(file => seconds[file][1]),
      v8: over(file => reference[file][1])?.median,
      unlimited: passed.length,
      slowest: passed.sort((a, b) => both(b) - both(a)).slice(0, 20).map(file => [ file, seconds[file][0], seconds[file][1] ])
    };
  };
  return { files: files.length, engines: Object.fromEntries(engines.map(engine => [ engine, describe(engine) ])) };
};
