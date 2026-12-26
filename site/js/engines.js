// Names, colours and one-line descriptions of the engines. An engine keeps its colour everywhere;
// the ones without a colour of their own are gray. An _exp engine is its base engine with experimental flags.
const abbreviations = { sm: 'SM', jsc: 'JSC' };

const known = {
  js2: ['js2', 'compiles to WebAssembly', 'magenta'],
  v8: ['V8', 'Chrome, Node.js, Deno', 'blue'],
  sm: ['SpiderMonkey', 'Firefox', 'orange'],
  jsc: ['JavaScriptCore', 'Safari, Bun', 'aqua'],
  qjs: ['QuickJS', 'small, embeddable, in C', 'yellow'],
  boa: ['Boa', 'embeddable, in Rust', 'red'],
  kiesel: ['Kiesel', 'in Zig', 'green'],
  porffor: ['Porffor', 'compiles ahead of time', 'violet'],
  bun_aot: ['Bun AOT', 'bun compile, machine code'],
  nightmonkey: ['NightMonkey', 'compiles to WebAssembly, with SpiderMonkey'],
  javy: ['Javy', 'QuickJS in WebAssembly'],
  perry: ['Perry', 'compiles to machine code'],
  scriptc: ['scriptc', 'compiles to machine code'],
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

const interpreter = { runs: ['interpreter'], accepts: ['js'] };
const jit = { runs: ['jit'], accepts: ['js'] };
const compiler = (accepts, output, memory) => ({ runs: ['aot'], accepts, output, ...(memory && { memory }) });

/**
 * The groups that the filters use, after what each project says about itself. `output` and `memory` are those of the
 * build that we measured, also where a compiler has other targets. An interpreter and a JIT compiler have no output.
 */
const groups = {
  js2: compiler(['js', 'ts'], ['wasm'], ['gc']),
  porffor: compiler(['js', 'ts'], ['native']),
  bun_aot: compiler(['js', 'ts'], ['native']),
  nightmonkey: compiler(['js'], ['wasm'], ['linear']),
  perry: compiler(['ts', 'subset'], ['native']),
  scriptc: compiler(['ts', 'subset'], ['native']),
  javy: { ...interpreter, output: ['wasm'], memory: ['linear'] },
  njs: { ...interpreter, accepts: ['subset'] },
  v8: jit, sm: jit, jsc: jit,
  boa: interpreter, kiesel: interpreter, libjs: interpreter, nova: interpreter, qjs: interpreter, qjs_ng: interpreter, xs: interpreter,
};

export const describe = id => {
  const experimental = id.endsWith('_exp');
  const base = experimental ? id.slice(0, -4) : id;
  const [name, about, colour = 'gray'] = known[base] ?? [id, ''];
  const flagged = text => (experimental ? `${text} + flags` : text);
  return {
    id, experimental, name: flagged(name), short: flagged(abbreviations[base] ?? name), about: experimental ? 'experimental features on' : about,
    groups: groups[base] ?? {}, colour: `var(--${colour})`, quiet: colour === 'gray',
  };
};
