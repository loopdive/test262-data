// The filters that choose the engines of the whole page. They are kept in the address, such as ?runs=aot&output=wasm.
import { $, el } from './ui.js';

/** Buttons: [ filter, value, label, explanation ]. Of the buttons of one filter at most one is pressed. */
const buttons = [
  ['runs', 'aot', 'AOT', 'Compiles ahead of time, before the program runs'],
  ['standalone', 'yes', 'Standalone', 'What it compiles runs without a JavaScript engine, neither beside it nor inside it'],
  ['output', 'wasm', 'WebAssembly', 'Compiles to WebAssembly'],
  ['output', 'native', 'Native', 'Compiles to machine code for the processor'],
  ['runs', 'jit', 'JIT', 'Compiles while the program runs'],
  ['runs', 'interpreter', 'Interpreter', 'Runs the program without compiling it to machine code'],
];
const lists = {
  accepts: ['Accepts', { all: 'anything', js: 'full JavaScript', ts: 'TypeScript', subset: 'a subset only', own: 'a language of its own' }],
  memory: ['Wasm memory', { all: 'anything', linear: 'linear', gc: 'garbage collected' }],
};
const ALL = 'all';
const known = (key, value) => value in (lists[key]?.[1] ?? {}) || buttons.some(([filter, x]) => filter === key && x === value);

/** Draws the filters and returns the test for an engine's groups. */
export const engineFilter = onchange => {
  const address = new URLSearchParams(location.search);
  const chosen = Object.fromEntries(['runs', 'standalone', 'output', 'accepts', 'memory'].map(key => [key, known(key, address.get(key)) ? address.get(key) : ALL]));

  const choose = (key, value) => {
    chosen[key] = value;
    const url = new URL(location.href);
    if (value === ALL) url.searchParams.delete(key); else url.searchParams.set(key, value);
    window.history.replaceState(null, '', url);
    draw();
    onchange();
  };
  const toggles = buttons.map(([key, value, text, title]) => el('button', { type: 'button', title, text, onclick: () => choose(key, chosen[key] === value ? ALL : value) }));
  const draw = () => toggles.forEach((toggle, i) => toggle.setAttribute('aria-pressed', String(chosen[buttons[i][0]] === buttons[i][1])));
  draw();

  $('filters').replaceChildren(el('div', { class: 'toggles' }, ...toggles), ...Object.entries(lists).map(([key, [label, options]]) => el('label', {}, label,
    el('select', { onchange: event => choose(key, event.target.value) }, ...Object.entries(options).map(([value, text]) => el('option', { value, text, selected: value === chosen[key] }))))));

  return groups => Object.entries(chosen).every(([key, value]) => value === ALL || groups[key]?.includes(value));
};
