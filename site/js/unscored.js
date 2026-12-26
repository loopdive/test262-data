// Ahead-of-time compilers that have no results here, and why. The groups are those of engines.js.
import { $, el } from './ui.js';

const github = path => `https://github.com/${path}`;
const HELPERS = 'Does not build the code that every test of test262 starts with';

/** [ name, address, what it accepts, what it compiles to, Wasm memory, why it has no score ] */
const compilers = [
  ['AssemblyScript', github('AssemblyScript/assemblyscript'), 'own', 'wasm', 'linear', 'A language of its own in the style of TypeScript. The tests are not valid programs in it.'],
  ['ChadScript', github('cs01/ChadScript'), 'subset', 'native', null, 'Not tried yet: not released, it has to be built from source.'],
  ['geatsc', github('geastack/compiler'), 'subset', 'native', null, `${HELPERS}: it needs types to choose the representation of values.`],
  ['GoodScript', github('fcapolini/goodscript'), 'subset', 'native', null, `${HELPERS}: "this" in functions and prototypes are left out on purpose.`],
  ['Hop', github('manuel-serrano/hop'), 'js', 'native', null, 'Not tried yet: it has to be built from source.'],
  ['Ibex', github('expo/ibex'), 'subset', 'native', null, 'Not tried yet: it has to be built from source. It compiles a strict subset of TypeScript, the rest runs in its virtual machine.'],
  ['jawsm', github('drogus/jawsm'), 'js', 'wasm', 'gc', 'Not tried yet: it has to be built from source. Its authors call it experimental and report about 25% of test262.'],
  ['jz', github('dy/jz'), 'subset', 'wasm', 'linear', `${HELPERS}: String can't be used as a value.`],
  ['MakeCode (PXT)', github('microsoft/pxt'), 'subset', 'native', null, 'Compiles for microcontrollers only, and leaves out the dynamic features of JavaScript.'],
  ['Nerd (NectarJS)', github('NectarJS/nectarjs'), 'subset', 'native', null, 'Not tried yet. It compiles a subset of JavaScript with additions.'],
  ['nish', github('amritk/nish'), 'subset', 'native', null, `${HELPERS}: every value needs a type.`],
  ['scriptw', 'https://www.npmjs.com/package/scriptw', 'subset', 'wasm', 'gc', `${HELPERS}: some types of functions are not supported.`],
  ['SharpTS', github('nickna/SharpTS'), 'ts', 'other', null, 'Not tried yet. It compiles to .NET, and has an interpreter too.'],
  ['Static Hermes', github('facebook/hermes'), 'js', 'native', null, 'Not tried yet: its native mode is still in development and has to be built from source.'],
  ['Tsonic', github('tsoniclang/tsonic'), 'own', 'native', null, 'A language of its own with the syntax of TypeScript.'],
  ['typeCAD HAL', github('typecad/hal'), 'subset', 'native', null, 'Compiles firmware through C++, not general programs.'],
  ['TypeScriptCompiler', github('ASDAlexander77/TypeScriptCompiler'), 'subset', 'native wasm', 'linear', 'Not tried yet.'],
  ['Wasmnizer-ts', github('web-devkits/Wasmnizer-ts'), 'subset', 'wasm', 'gc', 'Not tried yet. It compiles a strict subset of TypeScript, and dynamic types need functions of a host.'],
  ['xbintsc', github('zy445566/xbintsc'), 'subset', 'native', null, `Builds the code that every test starts with, but functions with properties of their own, such as assert.sameValue, don't work.`],
  ['Zena', github('elematic/zena'), 'own', 'wasm', 'gc', 'A language of its own that starts from the syntax of TypeScript.'],
].map(([name, address, accepts, output, memory, reason]) => ({ name, address, reason, groups: {
  // Ibex's programs need its virtual machine
  runs: name === 'Ibex' ? ['aot', 'engine'] : ['aot'], standalone: name === 'Ibex' ? [] : ['yes'], accepts: [accepts], output: output.split(' '), memory: memory ? [memory] : [],
} }));

const names = {
  js: 'JavaScript', ts: 'TypeScript', subset: 'a subset', own: 'its own language',
  native: 'native code', wasm: 'WebAssembly', other: '.NET', linear: 'linear', gc: 'garbage collected',
};
const text = group => group.map(x => names[x]).join(', ') || '–';

export const unscored = state => () => {
  const shown = compilers.filter(({ groups }) => state.matches(groups));
  $('unscored').hidden = !shown.length;
  $('unscored-table').replaceChildren(
    el('thead', {}, el('tr', {}, ...['Compiler', 'Accepts', 'Compiles to', 'Wasm memory', 'Why it has no score'].map(title => el('th', { scope: 'col', text: title })))),
    el('tbody', {}, ...shown.map(({ name, address, reason, groups }) => el('tr', {}, el('th', { scope: 'row' }, el('a', { href: address, text: name })),
      ...[groups.accepts, groups.output, groups.memory].map(group => el('td', { text: text(group) })), el('td', { class: 'why', text: reason })))));
};
