// The filters that choose the engines of the whole page. They are kept in the address, such as ?runs=all&output=wasm.
import { $, el } from './ui.js';

const filters = {
  runs: ['Runs code with', { all: 'anything', aot: 'an ahead-of-time compiler', interpreter: 'an interpreter', jit: 'a JIT compiler' }],
  accepts: ['Accepts', { all: 'anything', js: 'full JavaScript', ts: 'TypeScript', subset: 'a subset only', own: 'a language of its own' }],
  output: ['Compiles to', { all: 'anything', native: 'native code', wasm: 'WebAssembly' }],
  memory: ['Wasm memory', { all: 'anything', linear: 'linear', gc: 'garbage collected' }],
};
const defaults = { runs: 'aot', accepts: 'all', output: 'all', memory: 'all' };

/** Draws the filters and returns the test for an engine's groups. */
export const engineFilter = onchange => {
  const address = new URLSearchParams(location.search);
  const chosen = Object.fromEntries(Object.entries(defaults).map(([key, value]) => [key, address.get(key) in filters[key][1] ? address.get(key) : value]));

  const choose = (key, value) => {
    chosen[key] = value;
    const url = new URL(location.href);
    if (value === defaults[key]) url.searchParams.delete(key); else url.searchParams.set(key, value);
    window.history.replaceState(null, '', url);
    onchange();
  };
  $('filters').replaceChildren(...Object.entries(filters).map(([key, [label, options]]) => el('label', {}, label,
    el('select', { onchange: event => choose(key, event.target.value) }, ...Object.entries(options).map(([value, text]) => el('option', { value, text, selected: value === chosen[key] }))))));

  return groups => Object.entries(chosen).every(([key, value]) => value === 'all' || groups[key]?.includes(value));
};
