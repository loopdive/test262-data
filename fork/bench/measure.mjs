// Measures programs of bundle.mjs with every engine, one after the other: how long it compiles, starts and runs, its peak
// memory and the size of what it builds. Run it in .test262-fyi:
//   node ../fork/bench/measure.mjs <folder with the bundles> <results.json> <program> [engine ...]
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { cpus, tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import engines from './engines.mjs';

const REPEATS = 5;
/** A program that ran for so long in all is repeated only three times. */
const LONG_RUNS = 60_000;
const COMPILE_SECONDS = 600, RUN_SECONDS = 120;
/** A program that compiles longer than this is compiled only once. */
const LONG_COMPILATION = 30_000;

const [ bundles, resultsFile, program, ...wanted ] = process.argv.slice(2);
const source = resolve(bundles, `${program}.js`);
const folder = mkdtempSync(join(tmpdir(), 'bench-'));
const peak = join(folder, 'peak');
if (spawnSync('cc', [ '-O2', '-o', peak, join(import.meta.dirname, 'peak.c') ], { stdio: 'inherit' }).status !== 0) throw new Error('no C compiler');

const run = (command, seconds) => {
  const report = join(folder, 'report');
  const { stdout, stderr } = spawnSync(peak, [ report, seconds, ...command ], { encoding: 'utf8', maxBuffer: 2 ** 28 });
  const [ start, ms, memory, code ] = readFileSync(report, 'utf8').split(' ').map(Number);
  return { start, ms, memory, code, timeout: ms >= seconds * 1000, stdout, stderr };
};
const median = values => {
  const sorted = values.toSorted((a, b) => a - b), middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};
const round = value => Math.round(value * 10) / 10;
const size = file => statSync(file).size;
/** The line that says what went wrong, without the paths of this machine. */
const reason = ({ timeout, code, stdout, stderr }, seconds) => {
  if (timeout) return `not done after ${seconds} seconds`;
  const lines = `${stderr}\n${stdout}`.split('\n').map(line => line.trim()).filter(Boolean);
  const line = lines.find(x => /\w*Error: ./.test(x)) ?? lines.find(x => /error|exception|not supported|unsupported|panic/i.test(x)) ?? lines.at(-1) ?? '';
  const ended = code < 0 ? `ended by signal ${-code}` : `exit code ${code}`;
  return (line.replaceAll(/(\/[\w.@-]+)+\//g, '').slice(0, 200) || ended);
};
const which = name => (name.includes('/') ? name : process.env.PATH.split(delimiter).map(x => join(x, name)).find(existsSync));

let right;
const measure = (name, { compile, module = x => x, runtime = [], run: start }) => {
  const output = join(folder, name);
  const result = { runtime: runtime.reduce((sum, file) => sum + size(realpathSync(which(file))), 0) };
  if (compile) {
    // some build their runtime the first time, which is part of installing them
    const first = join(folder, 'first.js');
    writeFileSync(first, 'console.log(1);\n');
    run(compile(first, output), COMPILE_SECONDS);
    rmSync(output, { force: true });

    const times = [];
    do {
      // several compilers keep what they built, so every round gets a source of its own
      const copy = join(folder, `${program}-${times.length}.js`);
      writeFileSync(copy, `${readFileSync(source, 'utf8')}\n// ${folder} ${times.length}\n`);
      const compiled = run(compile(copy, output), COMPILE_SECONDS);
      if (compiled.code !== 0 || !existsSync(output)) return { ...result, status: 'does not compile', reason: reason(compiled, COMPILE_SECONDS) };
      times.push(compiled.ms);
    } while (times.length < 3 && times[0] < LONG_COMPILATION);
    result.compile = Math.round(median(times));
  }
  const built = readFileSync(compile ? module(output) : source);
  Object.assign(result, { module: built.length, compressed: gzipSync(built, { level: 9 }).length });

  const runs = [];
  let spent = 0;
  while (runs.length < (spent > LONG_RUNS ? 3 : REPEATS)) {
    const ran = run(start(output, source), RUN_SECONDS);
    spent += ran.ms;
    const [ , answer ] = /^result (.*)$/m.exec(ran.stdout) ?? [];
    const times = /^times (\d+) (\d+) (\d+)$/m.exec(ran.stdout)?.slice(1).map(Number);
    if (!answer || !times) return { ...result, status: 'fails', reason: reason(ran, RUN_SECONDS) };
    right ??= answer; // V8 comes first
    if (answer !== right) return { ...result, status: 'wrong result', reason: `${answer} instead of ${right}` };
    runs.push({ start: Math.max(0, times[0] - ran.start), load: times[1] - times[0], work: times[2] - times[1], memory: ran.memory });
  }
  for (const key of [ 'start', 'load', 'work', 'memory' ]) result[key] = round(median(runs.map(x => x[key])));
  return { ...result, status: 'right' };
};

const results = {};
for (const [ name, engine ] of Object.entries(engines)) {
  if (name !== 'v8' && wanted.length && !wanted.includes(name)) continue;
  results[name] = measure(name, engine);
  console.log(name, JSON.stringify(results[name]));
  if (name === 'v8' && results.v8.status !== 'right') throw new Error(`V8 can't run ${program}`);
}
writeFileSync(resultsFile, JSON.stringify({ program, source: size(source), system: cpus()[0].model, engines: results }));
