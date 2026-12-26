// How each engine builds a program into a file and runs it. The paths are relative to .test262-fyi, where the engines
// are. Every engine gets the same bundle and its own defaults for a finished program.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';

const bin = (engine, name) => `tools/${engine}/node_modules/.bin/${name}`;
const native = compile => ({ compile, run: program => [ program ] });
/** For compilers whose output runs in Wasmtime, which turns it into machine code first, as part of compiling. */
const wasm = (compile, ...invoke) => ({ compile, module: program => `${program}.wasm`, runtime: [ 'wasmtime' ], run: program => [ 'wasmtime', 'run', '--allow-precompiled', ...invoke, program ] });
const adapter = engine => join(import.meta.dirname, '../../engines', engine, 'compile.mjs');
const v8 = (...flags) => ({ runtime: [ 'v8/d8', 'v8/icudtl.dat', 'v8/snapshot_blob.bin' ], run: (_, source) => [ 'v8/d8', ...flags, source ] });

/** The source for a shell that may have `print` instead of a console that writes to the output. */
const printing = source => {
  const copy = join(tmpdir(), `printing-${basename(source)}`);
  writeFileSync(copy, `if (typeof print === 'function') globalThis.console = { log: x => print(x) };\n${readFileSync(source, 'utf8')}`);
  return copy;
};
const shell = (...command) => ({ runtime: [ command[0] ], run: (_, source) => [ ...command, printing(source) ] });
/** A shell with libraries of its own in a folder, which is there only after setup.mjs. */
const withLibraries = (folder, isLibrary, engine) => ({
  ...engine,
  get runtime() { return [ ...engine.runtime, ...(existsSync(folder) ? readdirSync(folder).filter(isLibrary).map(name => join(folder, name)) : []) ]; },
});

/** The first one is the reference: its results are the right ones. */
export default {
  v8: v8(),
  // V8 with a tier as the highest one: code that runs often is compiled again by the next tier up to that one
  v8_maglev: v8('--no-turbofan'),
  v8_sparkplug: v8('--no-maglev', '--no-turbofan'),
  v8_ignition: v8('--no-sparkplug', '--no-maglev', '--no-turbofan'),
  js2: wasm((source, program) => [ 'node', join(import.meta.dirname, 'js2.mjs'), source, program ]),
  porffor: native((source, program) => [ './porf', 'native', source, '-o', program ]),
  bun_aot: native((source, program) => [ bin('bun_aot', 'bun'), 'compile', source, '--outfile', program ]),
  perry: native((source, program) => [ bin('perry', 'perry'), 'compile', source, '-q', '-o', program ]),
  scriptc: native((source, program) => [ bin('scriptc', 'scriptc'), 'build', source, '--no-keep-llvm', '-o', program ]),
  visaljs: native((source, program) => [ bin('visaljs', 'visaljs'), 'build', source, '-o', program ]),
  maligator: native((source, program) => [ 'node', adapter('maligator'), source, program, '--production' ]),
  tsn: native((source, program) => [ 'tools/tsn/bin/tsn', 'build', '--release', '--strip', source, '-o', program ]),
  chamois: native((source, program) => [ bin('chamois', 'chamois'), 'build', source, '--aot', '-o', program ]),
  nightmonkey: wasm((source, program) => [ 'node', adapter('nightmonkey'), source, 'packages', program ], '--invoke', 'run()'),
  javy: wasm((source, program) => [ 'node', adapter('javy'), source, 'script', program ]),
  sm: withLibraries('sm', name => /\.so$/.test(name), shell('sm/js')),
  // its Linux build works only with the C library and the loader beside it
  jsc: withLibraries('jsc/lib', name => /\.so/.test(name), { ...shell('jsc/lib/ld-linux-x86-64.so.2', '--library-path', 'jsc/lib', 'jsc/bin/jsc'), runtime: [ 'jsc/bin/jsc' ] }),
  // the command that people install, test262 runs in another one
  qjs: shell('./qjs-installed'),
  qjs_ng: shell('./qjs_ng-installed'),
  boa: shell('./boa'),
  kiesel: shell('./kiesel'),
  nova: shell('./nova', 'eval'),
  njs: shell('./njs'),
  xs: shell('./xs', '-s'),
};
