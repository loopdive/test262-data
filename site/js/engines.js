// Names, colours and one-line descriptions of the engines. An engine keeps its colour everywhere; the ones that are
// no longer tested are gray. An _exp engine is its base engine with experimental flags.
const abbreviations = { sm: 'SM', jsc: 'JSC', v8_maglev: 'Maglev', v8_sparkplug: 'Sparkplug', v8_ignition: 'Ignition' };

const known = {
  js2: ['js2 Wasm GC', 'compiles to WebAssembly with garbage collection', 'magenta'],
  js2_linear: ['js2 Wasm linear', 'compiles to WebAssembly with linear memory'],
  js2_native: ['js2 native', 'compiles to machine code'],
  v8: ['V8', 'Chrome, Node.js, Deno', 'blue'],
  v8_maglev: ['V8 up to Maglev', 'without TurboFan, the last tier', 'blue'],
  v8_sparkplug: ['V8 up to Sparkplug', 'without the optimizing tiers', 'blue'],
  v8_ignition: ['V8 only Ignition', 'only the interpreter', 'blue'],
  sm: ['SpiderMonkey', 'Firefox', 'orange'],
  jsc: ['JavaScriptCore', 'Safari, Bun', 'aqua'],
  bun: ['Bun', 'a runtime on JavaScriptCore'],
  qjs: ['QuickJS', 'small, embeddable, in C', 'yellow'],
  boa: ['Boa', 'embeddable, in Rust', 'red'],
  kiesel: ['Kiesel', 'in Zig', 'green'],
  porffor: ['Porffor', 'compiles ahead of time', 'violet'],
  bun_aot: ['Bun AOT', 'bun compile, machine code'],
  nightmonkey: ['NightMonkey', 'compiles to WebAssembly, with SpiderMonkey'],
  javy: ['Javy', 'QuickJS in WebAssembly'],
  perry: ['Perry', 'compiles to machine code'],
  scriptc: ['scriptc', 'compiles to machine code'],
  visaljs: ['visaljs', 'compiles to C'],
  maligator: ['Maligator', 'compiles to C'],
  tsn: ['tsn', 'compiles to C'],
  chamois: ['Chamois', 'compiles to C, with an interpreter'],
  nova: ['Nova', 'data-oriented, in Rust'],
  qjs_ng: ['QuickJS-NG', 'community fork of QuickJS'],
  xs: ['XS', 'Moddable, microcontrollers'],
  njs: ['njs', 'nginx scripting'],
  libjs: ['LibJS', 'Ladybird browser'],
  hermes: ['Hermes', 'React Native'],
  graaljs: ['GraalJS', 'GraalVM'],
  engine262: ['engine262', 'the specification in JavaScript'],
  chakra: ['ChakraCore', 'old Edge'],
  rhino: ['Rhino', 'in Java'],
  nashorn: ['Nashorn', 'in Java'],
  bali: ['Bali', 'in Nim'],
  babel: ['Babel', 'compiled to ES5'],
  swc: ['SWC', 'compiled to ES5'],
  sucrase: ['Sucrase', 'compiled to ES5'],
};

/** More colours, darker and paler than the named ones. */
const hue = degrees => `light-dark(oklch(48% 0.1 ${degrees}), oklch(80% 0.09 ${degrees}))`;
const others = ['bun_aot', 'bun', 'nightmonkey', 'javy', 'perry', 'scriptc', 'visaljs', 'maligator', 'tsn', 'chamois', 'nova', 'qjs_ng', 'xs', 'njs', 'libjs', 'js2_linear', 'js2_native'];

const interpreter = { runs: ['engine', 'interpreter'], accepts: ['js'] };
const jit = { runs: ['engine', 'interpreter', 'jit'], accepts: ['js'] };
const compiler = (accepts, output, memory) => ({ runs: ['aot'], accepts, output, ...(memory && { memory }) });
/** A compiler whose programs hold a JavaScript engine: JavaScriptCore, SpiderMonkey or an interpreter of its own. */
const withEngine = groups => ({ ...groups, runs: ['aot', 'engine', 'interpreter'] });
/** Whether what a compiler builds runs without a JavaScript engine. */
const standalone = ({ runs = [] }) => (runs.includes('aot') && !runs.includes('engine') ? ['yes'] : []);

/**
 * The groups that the filters use, after what each project says about itself. `output` and `memory` are those of the
 * build that we measured, also where a compiler has other targets. An interpreter and a JIT compiler have no output.
 */
const groups = {
  js2: compiler(['js', 'ts'], ['wasm'], ['gc']),
  js2_linear: compiler(['js', 'ts'], ['wasm'], ['linear']),
  js2_native: compiler(['js', 'ts'], ['native']),
  porffor: compiler(['js', 'ts'], ['native']),
  bun_aot: withEngine(compiler(['js', 'ts'], ['native'])),
  nightmonkey: withEngine(compiler(['js'], ['wasm'], ['linear'])),
  perry: compiler(['ts', 'subset'], ['native']),
  scriptc: compiler(['ts', 'subset'], ['native']),
  visaljs: compiler(['js', 'ts'], ['native']),
  maligator: compiler(['js', 'ts'], ['native']),
  tsn: compiler(['ts', 'subset'], ['native']),
  chamois: withEngine(compiler(['js', 'ts'], ['native'])),
  javy: { ...interpreter, output: ['wasm'], memory: ['linear'] },
  njs: { ...interpreter, accepts: ['subset'] },
  v8: jit, bun: { ...jit, accepts: ['js', 'ts'] }, sm: jit, jsc: jit, v8_maglev: jit, v8_sparkplug: jit, v8_ignition: interpreter,
  boa: interpreter, kiesel: interpreter, libjs: interpreter, nova: interpreter, qjs: interpreter, qjs_ng: interpreter, xs: interpreter,
};

/** Where the projects are: on GitHub or Codeberg, and on npm where that is a way to install the engine itself. */
export const projects = {
  js2: { github: 'loopdive/js2', npm: '@loopdive/js2' },
  js2_linear: { github: 'loopdive/js2', npm: '@loopdive/js2' },
  js2_native: { github: 'loopdive/js2', npm: '@loopdive/js2' },
  v8: { github: 'v8/v8' },
  sm: { github: 'mozilla-firefox/firefox' },
  jsc: { github: 'WebKit/WebKit' },
  qjs: { github: 'bellard/quickjs' },
  qjs_ng: { github: 'quickjs-ng/quickjs' },
  boa: { github: 'boa-dev/boa' },
  kiesel: { codeberg: 'kiesel-js/kiesel' },
  nova: { github: 'trynova/nova' },
  xs: { github: 'Moddable-OpenSource/moddable' },
  njs: { github: 'nginx/njs' },
  libjs: { github: 'LadybirdBrowser/ladybird' },
  porffor: { github: 'CanadaHonk/porffor', npm: 'porffor' },
  bun: { github: 'oven-sh/bun', npm: 'bun' },
  bun_aot: { github: 'oven-sh/bun', npm: 'bun' },
  perry: { github: 'PerryTS/perry', npm: '@perryts/perry' },
  scriptc: { github: 'vercel-labs/scriptc', npm: 'scriptc' },
  visaljs: { github: 'invisal/visaljs', npm: 'visaljs' },
  maligator: { github: 'dirkdev98/maligator', npm: '@maligator/cli' },
  tsn: { github: 'typenoon/tsn' },
  chamois: { github: 'tsapeta/chamois', npm: 'chamois' },
  nightmonkey: { github: 'bytecodealliance/nightmonkey' },
  javy: { github: 'bytecodealliance/javy' },
};

/**
 * What the projects aim or claim to be compatible with, by their own documents of December 2026, whatever our results say:
 * programs with npm packages, and Node.js with its modules. For ECMAScript see `accepts`: all that is not a subset.
 */
const compatible = {
  npm: ['bun', 'bun_aot', 'chamois', 'js2', 'js2_linear', 'js2_native', 'maligator', 'perry', 'porffor', 'scriptc', 'tsn', 'visaljs'],
  node: ['bun', 'bun_aot', 'maligator', 'perry', 'scriptc', 'tsn', 'visaljs'],
};

export const describe = id => {
  const experimental = id.endsWith('_exp');
  const base = experimental ? id.slice(0, -4) : id;
  const [name, about, colour] = known[base] ?? [id, ''], own = groups[base] ?? {};
  // neighbours in the list get hues that are far apart
  const other = others.indexOf(base), hues = (other * 7 * 360) / others.length;
  const flagged = text => (experimental ? `${text} + flags` : text);
  return {
    id, experimental, name: flagged(name), short: flagged(abbreviations[base] ?? name), about: experimental ? 'experimental features on' : about,
    groups: { ...own, standalone: standalone(own), compatible: Object.keys(compatible).filter(x => compatible[x].includes(base)) }, colour: colour ? `var(--${colour})` : other >= 0 ? hue(hues % 360) : 'var(--gray)', quiet: !colour && other < 0,
  };
};
