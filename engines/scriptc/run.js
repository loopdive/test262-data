import compileFirst, { programPath } from '../../fork/compile-first.mjs';

const program = programPath('scriptc');

// SC0001 is an error in the source; the other numbers are for what scriptc does not support.
export default file => compileFirst(file, [ 'tools/scriptc/node_modules/.bin/scriptc', [ 'build', file, '--no-keep-llvm', '-o', program ] ], [ program, [] ], /error SC0001/);
