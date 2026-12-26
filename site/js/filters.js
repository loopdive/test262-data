// The filters that choose the engines of the whole page. They are kept in the address, such as ?runs=aot&output=wasm.
import { $, categories, el } from './ui.js';

/** Buttons: [ filter, value, label, explanation ]. A runtime can be in several categories, so several of them can be pressed. */
const buttons = [
  ...Object.entries(categories).map(([value, [label, title]]) => ['runs', value, label, title]),
  ['standalone', 'yes', 'Standalone', 'What it compiles runs without a JavaScript engine, neither beside it nor inside it'],
  ['output', 'wasm', 'WebAssembly', 'Compiles to WebAssembly'],
  ['output', 'native', 'Native', 'Compiles to machine code for the processor'],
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
  /** The chosen values of each filter, all of which an engine has to have. */
  const chosen = Object.fromEntries(['runs', 'standalone', 'output', 'accepts', 'memory'].map(key => [key, (address.get(key) ?? '').split(',').filter(value => known(key, value))]));

  const choose = (key, values) => {
    chosen[key] = values;
    const url = new URL(location.href);
    if (values.length) url.searchParams.set(key, values.join(',')); else url.searchParams.delete(key);
    window.history.replaceState(null, '', url);
    draw();
    onchange();
  };
  const press = (key, value) => {
    if (chosen[key].includes(value)) return choose(key, chosen[key].filter(x => x !== value));
    choose(key, key === 'runs' ? [...chosen[key], value] : [value]);
  };
  const toggles = buttons.map(([key, value, text, title]) => el('button', { type: 'button', title, text, onclick: () => press(key, value) }));
  const draw = () => toggles.forEach((toggle, i) => toggle.setAttribute('aria-pressed', String(chosen[buttons[i][0]].includes(buttons[i][1]))));
  draw();

  $('filters').replaceChildren(el('div', { class: 'toggles' }, ...toggles), ...Object.entries(lists).map(([key, [label, options]]) => el('label', {}, label,
    el('select', { onchange: event => choose(key, event.target.value === ALL ? [] : [event.target.value]) }, ...Object.entries(options).map(([value, text]) => el('option', { value, text, selected: chosen[key].includes(value) }))))));

  return groups => Object.entries(chosen).every(([key, values]) => values.every(value => groups[key]?.includes(value)));
};
