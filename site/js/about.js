// Who is behind each runtime, since when, and what it is known for, after what the projects say about themselves.
import { $, categories, el, swatch } from './ui.js';

/** [ who, since when, highlights, address, name of the address ] */
const texts = {
  v8: ['Google', 'First released in September 2008, with Chrome', 'Runs Chrome, Node.js and Deno. An interpreter and three compilers take over from each other, the more often a function runs.', 'https://v8.dev', 'v8.dev'],
  sm: ['Mozilla', 'First released in 1995, in Netscape Navigator', 'The first JavaScript engine, written by Brendan Eich. Runs Firefox. It can also be compiled to WebAssembly.', 'https://spidermonkey.dev', 'spidermonkey.dev'],
  jsc: ['Apple and the WebKit project', 'Started in 2001 from KDE\'s KJS, in Safari since 2003', 'Runs Safari and Bun. An interpreter and three compilers for code that runs often.', 'https://docs.webkit.org/Deep%20Dive/JSC/JavaScriptCore.html', 'docs.webkit.org'],
  bun: ['Oven, started by Jarred Sumner', 'First released in 2022', 'A runtime for servers and tools on JavaScriptCore, with Node.js\'s modules, a bundler, a test runner and a package manager in one program.', 'https://bun.com', 'bun.com'],
  qjs: ['Fabrice Bellard and Charlie Gordon', 'First released in July 2019', 'A small and complete engine in a few C files without dependencies, made to be put into other programs.', 'https://bellard.org/quickjs/', 'bellard.org/quickjs'],
  qjs_ng: ['The QuickJS-NG community', 'Started in November 2023 from QuickJS', 'QuickJS developed in the open, with regular releases, more platforms and tests on each of them.', 'https://quickjs-ng.github.io/quickjs/', 'quickjs-ng.github.io'],
  boa: ['The Boa community, started by Jason Williams', 'Public since August 2018', 'An engine in Rust for Rust programs. Its parts, such as the parser, can be used alone.', 'https://boajs.dev', 'boajs.dev'],
  kiesel: ['Linus Groh', 'Public since 2023', 'An engine in Zig that follows the text of the specification closely.', 'https://kiesel.dev', 'kiesel.dev'],
  nova: ['Aapo Alasuutari and the Nova community', 'Public since August 2022', 'An engine in Rust that stores objects by kind in arrays, to need less memory and use the processor\'s caches better.', 'https://trynova.dev', 'trynova.dev'],
  xs: ['Moddable', 'Open source since 2015, then from Kinoma', 'For microcontrollers with a few dozen kilobytes of memory. Code can be compiled to bytecode beforehand and run from flash memory.', 'https://www.moddable.com', 'moddable.com'],
  njs: ['NGINX, part of F5', 'Announced in September 2015 as nginScript', 'Scripts in the configuration of the nginx web server. It covers a part of the language and starts anew for each request.', 'https://nginx.org/en/docs/njs/', 'nginx.org'],
  libjs: ['The Ladybird project, started by Andreas Kling', 'Started in 2020 for SerenityOS', 'The engine of the Ladybird browser, written from scratch.', 'https://ladybird.org', 'ladybird.org'],
  javy: ['Shopify, since June 2023 at the Bytecode Alliance', 'Public since April 2021', 'Puts a program and QuickJS into one WebAssembly module, for places that run only WebAssembly.', 'https://github.com/bytecodealliance/javy', 'GitHub'],
  js2: ['Thomas Tränkler, Loopdive', 'On npm since June 2026', 'Compiles JavaScript and TypeScript to WebAssembly that uses the garbage collector of its host, without an engine or interpreter inside. It also has builds with linear memory and for machine code.', 'https://github.com/loopdive/js2', 'GitHub'],
  porffor: ['Oliver Medhurst', 'First released in July 2023', 'Compiles all of JavaScript ahead of time through C, with nothing interpreted. It aims at small programs that start fast.', 'https://porffor.dev', 'porffor.dev'],
  bun_aot: ['Oven, started by Jarred Sumner', 'Released in December 2026, with Bun 1.5', 'Compiles a program and its npm packages to machine code. The result holds a copy of the Bun runtime, but no JIT compiler.', 'https://bun.com/1.5', 'bun.com'],
  perry: ['Skelpo and contributors', 'Public since January 2026', 'Compiles TypeScript with LLVM to programs for desktop, phone, watch and TV, with the user interface of each system.', 'https://perryts.com', 'perryts.com'],
  scriptc: ['Vercel Labs', 'First released in July 2026', 'Uses the types that TypeScript checked to make machine code. It reports what it can\'t compile, and can embed QuickJS for such code.', 'https://scriptc.dev', 'scriptc.dev'],
  visaljs: ['invisal', 'First released in October 2026', 'Compiles a program and its npm packages through C to one file, without an interpreter. Servers with Express and Hono work.', 'https://github.com/invisal/visaljs', 'GitHub'],
  maligator: ['Dirk de Visser', 'First released in August 2026', 'Compiles JavaScript, and TypeScript whose types can be removed, to machine code. Parts such as eval and Intl can be left out.', 'https://maligator.ddv.tools', 'maligator.ddv.tools'],
  tsn: ['typenoon', 'Public since December 2026', 'A subset of TypeScript that is checked and compiled by a program in Rust, to small executables that start within a millisecond.', 'https://github.com/typenoon/tsn', 'GitHub'],
  chamois: ['Tomasz Sapeta', 'Public since December 2026', 'An engine for apps written in Swift, where a JIT compiler is often not allowed. It interprets programs or compiles them through C.', 'https://github.com/tsapeta/chamois', 'GitHub'],
  nightmonkey: ['The Bytecode Alliance', 'Public since September 2026', 'Compiles to WebAssembly on top of SpiderMonkey, which stays in the module for what the compiler leaves out. It predicts the types without running the program.', 'https://github.com/bytecodealliance/nightmonkey', 'GitHub'],
};

/** A small text about each engine that is shown. */
export const about = state => () => {
  const shown = state.listed().filter(({ id }) => id in texts)
    .sort((a, b) => a.name.localeCompare(b.name));
  $('about').hidden = !shown.length;
  $('about-list').replaceChildren(...shown.map(engine => {
    const [who, since, highlights, address, site] = texts[engine.id];
    return el('article', {},
      el('h3', {}, swatch(engine), engine.id === 'js2' ? 'js2' : engine.name),
      el('p', { class: 'tags' }, ...(engine.groups.runs ?? []).map(id => el('em', { class: 'tag', title: categories[id][1], text: categories[id][0] }))),
      el('p', { text: highlights }),
      el('p', { class: 'by' }, who, el('br'), since),
      el('p', {}, el('a', { href: address, text: site })));
  }));
};
