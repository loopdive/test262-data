# Our own runs of V8, Porffor and js2

This branch is [test262.fyi](https://github.com/test262-fyi/data) with js2 added, plus a workflow that runs only V8,
Porffor and js2 and publishes the result at <https://loopdive.github.io/test262-data/>. The runner is unchanged.
What a proposal to test262.fyi would contain is on branch `claude/project-thread-ksa3hx`: three `engines/js2` files and a
line in `controller/index.js`.

## What differs from test262.fyi

None of this belongs in a proposal:

- **Limits:** each step of a test may take 120 seconds and 3 GB, not 10 seconds and 1 GB (`fork/times.mjs`,
  `fork/memory.mjs`, one line in `util.js`). The page also says what would pass within the limits of test262.fyi.
- **Times:** `engines/*/run.js` record how long compiling and running took. Porffor therefore compiles and runs in two
  steps, js2 reports both itself (`--times`), and V8 compiles while it runs, so it has only one time.
- js2 is built from a commit instead of downloaded from a release.

## Start a run

Either of these:

- [Actions, "test262 results", Run workflow](https://github.com/loopdive/test262-data/actions/workflows/results.yml),
  with a commit or branch of loopdive/js2.
- Change `fork/run.json` on this branch and push.

`every` picks the tests: 50 runs every 50th test (1,083 of 54,111), 1 runs all of them. At most four jobs run at a
time, because loopdive/js2 uses the same runners for its merge queue.

A sample replaces the page until the next run. Only full runs enter the history chart.

## Run it on your own computer

macOS (Apple silicon) or Linux (x64), Node 25.5 or newer, pnpm, `unzip`, and
a recent `tcc` (Porffor's test262.fyi setup calls it; Ubuntu's is too old, build it from
<https://github.com/TinyCC/tinycc>). In a clone of this branch:

```sh
mkdir -p .test262-fyi parts
git clone --depth 1 https://github.com/tc39/test262 .test262-fyi/test262

# js2 from the commit that is checked out in your clone of loopdive/js2
(cd ../js2 && pnpm install --frozen-lockfile && node scripts/build-js2-executable.mjs "$OLDPWD/.test262-fyi/js2")

for engine in v8 porffor js2; do
  node fork/run-part.mjs $engine 500
  mkdir -p parts/$engine && mv .test262-fyi/results/$engine.json parts/$engine/
done

GITHUB_TOKEN=$(gh auth token) node fork/publish.mjs parts 500 '{}'
python3 -m http.server -d .test262-fyi/page 8262   # then open http://localhost:8262
```

This runs every 500th test, 109 in all. All tests take js2 about 41 hours on four cores.

## Where the page comes from

`site/` is new code in the style of [wasm.fyi](https://wasm.fyi). `fork/build-data.mjs` turns the results into the files
the page reads.
