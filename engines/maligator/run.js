import { join } from 'node:path';
import compileFirst, { programPath } from '../../fork/compile-first.mjs';

const program = programPath('maligator');

export default file => compileFirst(file, [ 'node', [ join(import.meta.dirname, 'compile.mjs'), file, program ] ], [ program, [] ], /Compile modules\.\.\. failed/);
