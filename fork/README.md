# The results of test262.fyi, with js2 from our own run

This branch is [test262.fyi](https://github.com/test262-fyi/data) with js2 added, plus a workflow that publishes
<https://loopdive.github.io/js-runtimes/>. The runner is unchanged. The page shows:

- **The official results** of all engines and their history as test262.fyi last published them (branch
  `gh-pages` of test262-fyi/data). Only the history leaves out days on which the run of an engine broke.
- **js2** from our own run, with the same revision of test262. The page says so, and that a sample is a sample.
- **Bun AOT, Chamois, Javy, Maligator, NightMonkey, Perry, scriptc, tsn and visaljs** from our own runs of a sample, because test262.fyi does not have them.
- **Times** from our own runs of all engines on the same kind of machine, because test262.fyi publishes none per test.

What a proposal to test262.fyi would contain is on branch `claude/project-thread-ksa3hx`: three `engines/js2` files and a
line in `controller/index.js`.

## What differs from test262.fyi

None of this belongs in a proposal:

- **Limits:** each step of a test may take 120 seconds and 3 GB, not 10 seconds and 1 GB (`fork/times.mjs`,
  `fork/memory.mjs`, one line in `util.js`). The page also says what would pass within the limits of test262.fyi.
- **Times:** `engines/*/run.js` record how long compiling and running took. Porffor therefore compiles and runs in two
  steps, js2 reports both itself (`--times`; the rest is the start of its executable), and V8 compiles while it runs, so it has only one time.
- js2 is built from a commit instead of downloaded from a release, by default from the newest of its main branch. Its
  host file (`runtime.js`, with `$262`) comes from the same commit, so that a test gets the same as in js2's own CI.

## The other engines

`.github/workflows/engines.yml` runs those in `fork/engines.json`, all on the same sample. It looks once a day and runs
an engine only if its newest version, test262 or the sample changed since its newest results, which stay stored as the
artifact `engine-<name>` for 90 days. Every publishing takes the newest ones. "Run workflow" with another `every` is a
trial: nothing is kept or published. With names of `engines` it runs only those, beside a run that is still going.

The entries with `official` are engines of test262.fyi. They run when test262.fyi has a new version of them, only for the
speed charts: their results
stay the official ones, and times are left out when an engine passes far less here than there. LibJS is not among them,
because it passes nothing at test262.fyi at the moment. Each engine is compared with V8 over the tests that both pass.

Every job also runs V8 with the same tests (`reference.json`), because engines run on different days and machines. The
page therefore shows the times of a run relative to V8, and beside them the time itself, the date and the processor.

Every engine counts the same way on the page, js2 too: a test passes only within the 10 seconds and 1 GB of test262.fyi
(`withinLimits` in `fork/times.mjs`), although our runs give it 120 seconds and 3 GB. What an engine would pass with
these is `unlimited` in `view/summary.json`. The categories of the switches are in `site/js/engines.js`.

The page can count only the tests up to an edition. A test belongs to the newest edition among its features, by
test262.fyi's own table (`fork/test-editions.mjs`). A test without features is ES5 if it says so, otherwise ES2015,
because test262 asks for the features in every newer test. Stars, downloads and the last commit come from
`fork/projects.mjs`, and while the page is open from GitHub (`site/js/projects.js`).

Each gets test262's own harness, unchanged, and `fork/runtime.js` as the host. What to know about the numbers:

- **Bun AOT** (`bun compile`), **Perry** and **scriptc** take a file as a module of its own. A script's `var` is therefore
  not a global variable, and the tests about that fail.
- These three do not say "SyntaxError" when they refuse a program that is not valid JavaScript. `engines/*/run.js`
  recognizes their messages, so that such a refusal counts as test262 wants it.
- **NightMonkey** (`componentize-js --nightmonkey`) runs a file's top level while it compiles. A script is therefore
  wrapped into a function that the program calls. That takes an `eval`, whose code NightMonkey mostly leaves to its
  interpreter: the times of these tests are not those of its compiled code. A module can't be wrapped: it runs
  during the compilation, by SpiderMonkey's interpreter.
- **visaljs** and **tsn** take every file as a module, which is strict. tsn checks types first and refuses a program with
  a type error, which some of test262's own helper files have for it.
- **Maligator** gets all optional parts of the language (`engines/maligator/setup.js`). It needs Clang 19.
- **Chamois** compiles a program to machine code and has an interpreter for the rest, such as `eval`.
- **Javy** takes every file as a module. A script is handed to its QuickJS with an indirect `eval`.
- NightMonkey's and Javy's programs run in Wasmtime. Compiling includes `wasmtime compile`.

## Real programs

`.github/workflows/programs.yml` looks once a day which engines or programs changed (`fork/bench/plan.mjs`) and
measures only those, with V8 on the same machine. All others keep their newest results (`fork/bench/merge.mjs`). The
programs in `fork/bench/programs` are made of npm
packages: how long it compiles, starts and runs, its peak memory and the size of the result. `fork/bench/bundle.mjs`
bundles each into one file, the same for all engines, and the result must be V8's. V8 also runs with a lower tier as its
highest (`fork/bench/engines.mjs`). "Run workflow" with names of programs is a trial.

## Start a run

`.github/workflows/nightly.yml` looks every evening (21:17 UTC) and starts one when js2 or test262 differ from the
published page; when only the official results do, it publishes the page again with them. It does nothing while a run is
still going, but looks again when a run that somebody started ends during the night. By hand, either of these:

- [Actions, "test262 results", Run workflow](https://github.com/loopdive/js-runtimes/actions/workflows/results.yml),
  with a commit or branch of loopdive/js2.
- Change `fork/run.json` on this branch and push.

`every` picks the tests: 50 runs every 50th test (1,083 of 54,111), 1 runs all of them. At most eight jobs run
at a time, because loopdive/js2 uses the same runners for its merge queue.

A run also takes over the newest official results; between runs the figures of the page do not change. A change in
`site/` is published right away with the same results. A sample replaces the figures
of js2 until the next run. Only full runs of js2 enter the history chart.

## Run it on your own computer

macOS (Apple silicon) or Linux (x64), Node 25.5 or newer, pnpm, `unzip`, `jq`, and
a recent `tcc` (Porffor's test262.fyi setup calls it; Ubuntu's is too old, build it from
<https://github.com/TinyCC/tinycc>). In a clone of this branch:

```sh
mkdir -p .test262-fyi parts
git clone --depth 1 -b gh-pages https://github.com/test262-fyi/data .test262-fyi/official
git clone https://github.com/tc39/test262 .test262-fyi/test262
git -C .test262-fyi/test262 checkout "$(jq -r .test262.revision .test262-fyi/official/meta.json)"

# js2 from the commit that is checked out in your clone of loopdive/js2
(cd ../js2 && pnpm install --frozen-lockfile && node scripts/build-js2-executable.mjs "$OLDPWD/.test262-fyi/js2")
cp ../js2/scripts/test262-fyi-runtime.js engines/js2/runtime.js

for engine in v8 porffor js2; do
  node fork/run-part.mjs $engine 500
  mkdir -p parts/$engine && mv .test262-fyi/results/$engine.json parts/$engine/
done

GITHUB_TOKEN=$(gh auth token) node fork/publish.mjs parts 500 '{}'
python3 -m http.server -d .test262-fyi/page 8262   # then open http://localhost:8262
```

This runs every 500th test, 109 in all. All tests take js2 about 41 hours on four cores.

## Where the page comes from

`site/` is new code in the style of [wasm.fyi](https://wasm.fyi). `fork/build-data.mjs` turns the official results
and ours into the files the page reads.

The page opens with the ahead-of-time compilers. The filters are part of the address: `?runs=all|aot|interpreter|jit`,
`accepts=js|ts|subset`, `output=native|wasm`, `memory=linear|gc`. The groups of an engine are in `site/js/engines.js` and
follow what its project says about itself; a new engine needs an entry there, or only `?runs=all` shows it. V8 is the
reference and is always there. "Of V8" is the share of the tests that V8 passes that an engine passes too, counted only
over the tests that the engine ran.
