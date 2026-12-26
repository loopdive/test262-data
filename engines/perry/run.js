import compileFirst, { programPath } from '../../fork/compile-first.mjs';

const program = programPath('perry');

// Like Bun, Perry takes every file as a module of its own. U006 is `with` in strict code.
export default file => compileFirst(file, [ 'tools/perry/node_modules/.bin/perry', [ 'compile', file, '-q', '-o', program ] ], [ program, [] ], /Parse (error|warning)|error\[U006\]/);
