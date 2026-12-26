import compileFirst, { programPath } from '../../fork/compile-first.mjs';

const program = programPath('bun_aot');

// Bun takes every file as a module of its own, so that a script's variables are not global. It names an error in the
// source by TypeScript's number, like TS1109.
export default file => compileFirst(file, [ 'tools/bun_aot/node_modules/.bin/bun', [ 'compile', file, '--outfile', program ] ], [ program, [] ], /^error: TS\d+/m);
