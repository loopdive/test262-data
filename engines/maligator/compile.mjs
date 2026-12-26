// Compiles a program with Maligator: node compile.mjs <source> <program> [options]
// Maligator builds only in a project and chooses where the program goes. All sources share one project, see setup.js.
import { spawnSync } from 'node:child_process';
import { copyFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';

const [ source, program, ...options ] = process.argv.slice(2).map((x, i) => (i < 2 ? resolve(x) : x));
const cli = resolve('tools/maligator/node_modules/@maligator/cli/bin/maligator.js');
const env = { CC: 'clang-19', CXX: 'clang++-19', ...process.env }; // it needs Clang 19 or newer
const { status, stdout, stderr } = spawnSync('node', [ cli, 'build', source, '--name', basename(program), ...options ], { cwd: 'tools/maligator/project', env, encoding: 'utf8' });

if (status !== 0) {
  console.error(stdout + stderr);
  process.exit(1);
}
copyFileSync(stdout.trim(), program); // it prints where the program is
