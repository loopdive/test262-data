// How each engine builds a program into a file and runs it. The paths are relative to .test262-fyi, where the engines
// are. Every engine gets the same bundle and its own defaults for a finished program.
import { join } from 'node:path';

const bin = (engine, name) => `tools/${engine}/node_modules/.bin/${name}`;
const native = compile => ({ compile, run: program => [ program ] });
/** For compilers whose output runs in Wasmtime, which turns it into machine code first, as part of compiling. */
const wasm = (compile, ...invoke) => ({ compile, module: program => `${program}.wasm`, runtime: [ 'wasmtime' ], run: program => [ 'wasmtime', 'run', '--allow-precompiled', ...invoke, program ] });
const adapter = engine => join(import.meta.dirname, '../../engines', engine, 'compile.mjs');
const v8 = (...flags) => ({ runtime: [ 'v8/d8', 'v8/icudtl.dat', 'v8/snapshot_blob.bin' ], run: (_, source) => [ 'v8/d8', ...flags, source ] });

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
};
