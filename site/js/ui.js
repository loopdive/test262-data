// Small building blocks shared by the sections. All text from the data goes in as text, never as markup.
export const $ = id => document.getElementById(id);

export const el = (tag, props = {}, ...children) => {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === false) continue;
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key === 'colour') node.style.setProperty('--c', value);
    else if (key === 'text') node.textContent = value;
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children);
  return node;
};

export const svg = (tag, attributes = {}, text) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  if (text !== undefined) node.textContent = text;
  return node;
};

/** How many tests of a scope an engine ran: our own runs may hold only a sample. */
export const ranIn = (scope, engine) => scope.ran[engine.index];
const COUNTS = ['pass', 'ran', 'v8', 'withV8', 'uncompiled'];
/** The counts of several scopes as one. */
export const sumOf = scopes => ({
  total: scopes.reduce((n, s) => n + s.total, 0),
  // the editions of test262.fyi don't have all of these, and without a scope every count is 0
  ...Object.fromEntries(COUNTS.map(key => [key, (scopes[0]?.[key] ?? new Array(32).fill(0)).map((_, i) => scopes.reduce((n, s) => n + (s[key]?.[i] ?? 0), 0))])),
});
/** V8 is what every engine is compared with: how many of the tests that V8 passes an engine passes, of those it ran. */
export const REFERENCE = 'v8';
export const ofReference = (scope, engine) => (scope.v8[engine.index] ? percent(scope.withV8[engine.index], scope.v8[engine.index]) : '–');
export const share = (scope, engine) => scope.pass[engine.index] / ranIn(scope, engine) || 0;

export const swatch = engine => el('i', { class: engine.experimental ? 'sw exp' : 'sw', colour: engine.colour });

/** What a runtime can be, in some cases several of them: the name and what it means. */
export const categories = {
  aot: ['AOT', 'Compiles ahead of time, before the program runs'],
  jit: ['JIT', 'Compiles to machine code while the program runs'],
  interpreter: ['Interpreter', 'Runs code without compiling it to machine code first'],
  engine: ['JS engine', 'Takes JavaScript source and runs it, also when it is part of what a compiler builds'],
};

/** The first two cells of an engine's row on a board. */
export const engineCells = (engine, place, about = engine.about, more = []) => [
  el('span', { class: 'n', text: place }),
  el('span', { class: 'who' }, swatch(engine), el('b', { text: engine.name }), ...(engine.groups.runs ?? []).map(id => el('em', { class: 'tag', title: categories[id][1], text: categories[id][0] })), el('span', { title: about, text: about }, ...more)),
];

export const number = n => n.toLocaleString('en-US');
/** 100% and 0% are kept for engines that pass everything or nothing. */
export const percent = (pass, total, digits = 1) => {
  if (pass === total || !pass) return pass ? '100%' : '0%';
  const smallest = 10 ** -digits;
  return `${Math.min(100 - smallest, Math.max(smallest, (100 * pass) / total)).toFixed(digits)}%`;
};
export const date = value => new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** When and on what something was measured, in the time zone of the reader. */
export const when = value => new Date(value).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const size = bytes => (bytes >= 1e7 ? `${Math.round(bytes / 1e6)} MB` : bytes >= 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : bytes >= 1000 ? `${Math.round(bytes / 1000)} kB` : `${bytes} B`);
/** How many times of V8's a value is. */
export const ofV8 = ratio => `${ratio < 0.095 ? ratio.toFixed(2) : ratio < 9.95 ? ratio.toFixed(1) : Math.round(ratio)} × V8`;
export const processor = model => model.replace(/\(R\)|\(TM\)| CPU| \d+-Core| Processor/g, '').replace(/ @.*/, '').trim();

/** A row of buttons of which one is pressed. */
export const segmented = (node, options, initial, onchange) => {
  const buttons = options.map(([value, label]) => el('button', {
    type: 'button', text: label, 'aria-pressed': String(value === initial),
    onclick: () => { buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(options[i][0] === value))); onchange(value); },
  }));
  node.replaceChildren(...buttons);
};

const tip = $('tip');
export const showTip = (event, ...content) => {
  tip.replaceChildren(...content);
  tip.hidden = false;
  const { offsetWidth: w, offsetHeight: h } = tip;
  const x = event.clientX + 16 + w > innerWidth - 8 ? event.clientX - w - 16 : event.clientX + 16;
  tip.style.left = `${Math.max(8, x)}px`;
  tip.style.top = `${Math.max(8, Math.min(event.clientY + 16, innerHeight - h - 8))}px`;
};
export const hideTip = () => { tip.hidden = true; };
addEventListener('scroll', hideTip, { passive: true });
