// Which engines the whole page shows: a switch for each engine, and above them one for each category, which switches all
// engines on or off that fit into it. The address keeps what is switched off, such as ?hide=njs,xs.
import { $, categories, el, swatch } from './ui.js';

/** Groups of [ filter, value, label, explanation ] under a title. */
const switches = {
  Kind: ['engine', 'interpreter', 'jit', 'aot'].map(id => ['runs', id, ...categories[id]]),
  Compatibility: [
    ['accepts', 'js', 'ECMAScript', 'Aims at all of the language'],
    ['compatible', 'npm', 'npm', 'Aims or claims to run npm packages'],
    ['compatible', 'node', 'Node.js', 'Aims or claims to offer the modules of Node.js'],
  ],
  Output: [
    ['standalone', 'yes', 'Standalone', 'What it compiles runs without a JavaScript engine, neither beside it nor inside it'],
    ['output', 'wasm', 'WebAssembly', 'Compiles to WebAssembly'],
    ['output', 'native', 'Native', 'Compiles to machine code for the processor'],
    ['memory', 'linear', 'Linear memory', 'WebAssembly that manages its own memory'],
    ['memory', 'gc', 'GC memory', 'WebAssembly that leaves the memory to the garbage collector of its host'],
  ],
  Language: [
    ['accepts', 'ts', 'TypeScript', 'Takes TypeScript without another tool'],
    ['accepts', 'subset', 'Subset', 'Leaves out parts of the language on purpose'],
  ],
};
/** Each engine is in one of these lists. */
const lists = ['JavaScript engines', 'Interpreters', 'AOT compilers'];
const listOf = ({ groups: { runs = [] } }) => lists[runs.includes('aot') ? 2 : runs.includes('jit') ? 0 : 1];

/** Draws the switches of `engines()` and returns which engines are switched off. */
export const engineSwitches = (engines, onchange) => {
  const hidden = new Set((new URLSearchParams(location.search).get('hide') ?? '').split(',').filter(Boolean));

  const set = (some, on) => {
    for (const { id } of some) if (on) hidden.delete(id); else hidden.add(id);
    const url = new URL(location.href);
    if (hidden.size) url.searchParams.set('hide', [...hidden].join(',')); else url.searchParams.delete('hide');
    window.history.replaceState(null, '', url);
    draw();
    onchange();
  };
  /** A switch for some engines, half on if only a part of them is shown. */
  const button = (some, props, ...content) => {
    const on = some.filter(e => !hidden.has(e.id)).length;
    return el('button', { type: 'button', 'aria-pressed': on === some.length ? 'true' : on ? 'mixed' : 'false', onclick: () => set(some, on < some.length), ...props }, ...content);
  };

  const draw = () => {
    const focused = document.activeElement?.dataset?.key;
    const all = engines();
    const fitting = ([key, value]) => all.filter(({ groups }) => groups[key]?.includes(value));
    $('filters').replaceChildren(
      el('div', { class: 'toggles' }, el('span', { text: 'Runtimes' }),
        el('button', { type: 'button', 'data-key': 'all', text: 'Show all', onclick: () => set(all, true) }),
        el('button', { type: 'button', 'data-key': 'none', text: 'Hide all', onclick: () => set(all, false) })),
      ...Object.entries(switches).map(([title, group]) => el('div', { class: 'toggles' }, el('span', { text: title }), ...group.filter(x => fitting(x).length).map(x => button(fitting(x), { title: x[3], 'data-key': x[1] }, x[2])))));
    $('chips').replaceChildren(...lists.map(title => el('div', { class: 'list' }, el('span', { text: title }),
      el('div', {}, ...all.filter(e => listOf(e) === title).sort((a, b) => a.name.localeCompare(b.name)).map(e => button([e], { 'data-key': e.id }, swatch(e), e.name))))));
    // the buttons are new ones, so the keyboard goes on where it was
    if (focused) document.querySelector(`[data-key="${focused}"]`)?.focus({ preventScroll: true });
  };
  draw();
  return { hidden, draw };
};
