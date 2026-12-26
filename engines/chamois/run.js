import compileFirst, { programPath } from '../../fork/compile-first.mjs';

const program = programPath('chamois');

// The program holds the test as machine code and the engine, whose interpreter runs what is not compiled.
export default file => compileFirst(file, [ 'tools/chamois/node_modules/.bin/chamois', [ 'build', file, '--aot', '-o', program ] ], [ program, [] ], /ParseError/);
