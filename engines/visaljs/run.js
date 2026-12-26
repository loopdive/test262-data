import compileFirst, { programPath } from '../../fork/compile-first.mjs';

const program = programPath('visaljs');

// Like Bun, visaljs takes every file as a module of its own. It names an error in the source SyntaxError itself.
export default file => compileFirst(file, [ 'tools/visaljs/node_modules/.bin/visaljs', [ 'build', file, '-o', program ] ], [ program, [] ]);
