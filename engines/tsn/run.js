import compileFirst, { programPath } from '../../fork/compile-first.mjs';

const program = programPath('tsn');
process.env.TSN_NO_TELEMETRY = '1';

// tsn takes every file as a module of its own. TS1... are TypeScript's numbers for errors in the syntax; the others are
// about types, or name what tsn does not support.
export default file => compileFirst(file, [ 'tools/tsn/bin/tsn', [ 'build', file, '-o', program ] ], [ program, [] ], /error\[TS1\d{3}\]/);
