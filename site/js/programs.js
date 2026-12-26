// What the engines need to compile and run programs made of npm packages: view/programs.json, from fork/bench.
import { $, date, el, ofV8, processor, REFERENCE, segmented, swatch, when } from './ui.js';
import { describe } from './engines.js';

const names = { hello: 'One line', acorn: 'Acorn', eslint: 'ESLint', lodash: 'lodash', marked: 'marked', prettier: 'Prettier', react: 'React', typescript: 'TypeScript', zod: 'zod' };
const order = Object.keys(names);

const duration = ms => (ms >= 10_000 ? `${Math.round(ms / 1000)} s` : ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : ms >= 10 ? `${Math.round(ms)} ms` : `${ms.toFixed(1)} ms`);
const size = bytes => (bytes >= 1e7 ? `${Math.round(bytes / 1e6)} MB` : bytes >= 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : bytes >= 1000 ? `${Math.round(bytes / 1000)} kB` : `${bytes} B`);
const times = (value, reference) => (reference ? ofV8(value / reference) : null);
const running = result => result.load + result.work;

/**
 * The columns of the table about one program: [ title, value to sort by, text, second line ]. Times of a run are first of
 * all relative to V8's on the same machine, because engines are measured on different days and machines.
 */
const columns = [
  ['Compiling', r => r.compile, r => duration(r.compile)],
  ['Start', r => r.start / r.v8.start, r => times(r.start, r.v8.start), r => duration(r.start)],
  ['Running', r => (running(r.v8) ? running(r) / running(r.v8) : running(r)), r => times(running(r), running(r.v8)) ?? duration(running(r)), r => running(r.v8) && duration(running(r))],
  ['Memory', r => r.memory, r => size(r.memory * 1024), r => times(r.memory, r.v8.memory)],
  ['Module', r => r.module, r => size(r.module), r => (r.compile ? `${size(r.compressed)} gzip` : 'the source itself')],
  ['Runtime beside it', r => r.runtime, r => (r.runtime ? size(r.runtime) : 'none')],
  ['Measured', r => r.measuredAt, r => when(r.measuredAt), r => processor(r.system)],
];

export const programs = (state, { programs: { programs: list, wasmtime, generatedAt } }) => {
  list = list.filter(x => x.program in names).sort((a, b) => order.indexOf(a.program) - order.indexOf(b.program));
  const ids = [...new Set(list.flatMap(x => Object.keys(x.engines)))];
  let chosen = (list.find(x => x.program === 'acorn') ?? list[0]).program, sortBy = 2;
  const engines = () => ids.map(describe).filter(state.visible);

  /** Which program works with which engine, and how long it runs. */
  const overview = () => $('programs-overview').replaceChildren(
    el('thead', {}, el('tr', {}, el('th', { scope: 'col', text: 'Running, compared with V8' }), ...engines().map(e => el('th', { scope: 'col' }, el('span', { title: e.name }, swatch(e), e.short))))),
    el('tbody', {}, ...list.filter(x => x.program !== 'hello').map(({ program, engines: results }) => el('tr', {}, el('th', { scope: 'row', text: names[program] }),
      ...engines().map(({ id, name }) => {
        const result = results[id];
        if (!result) return el('td', { title: `${name}: not measured yet`, text: '–' });
        if (result.status !== 'right') return el('td', { class: 'no', title: `${name} ${result.status}: ${result.reason}`, text: result.status === 'wrong result' ? 'wrong' : result.status === 'fails' ? 'fails' : 'not built' });
        const ratio = running(result) / running(result.v8);
        return el('td', { class: ratio <= 1.2 ? 's5' : ratio <= 2 ? 's4' : ratio <= 5 ? 's3' : ratio <= 15 ? 's2' : 's1', title: `${name}: ${duration(running(result))}`, text: id === REFERENCE ? duration(running(result)) : `${ratio < 10 ? ratio.toFixed(1) : Math.round(ratio)}×` });
      })))));

  /** Everything about one program. */
  const details = () => {
    const { engines: results } = list.find(x => x.program === chosen);
    const value = id => (results[id].status === 'right' ? columns[sortBy][1](results[id]) ?? 0 : Infinity);
    $('programs-details').replaceChildren(
      el('thead', {}, el('tr', {}, el('th', { scope: 'col', text: 'Engine' }), ...columns.map(([title], i) => el('th', { scope: 'col', 'aria-sort': i === sortBy && 'ascending' },
        el('button', { type: 'button', title: `Lowest ${title.toLowerCase()} first`, text: title, onclick: () => { sortBy = i; details(); } }))))),
      el('tbody', {}, ...engines().filter(e => results[e.id]).sort((a, b) => value(a.id) - value(b.id)).map(e => {
        const result = results[e.id];
        const head = el('th', { scope: 'row' }, el('span', { title: e.about }, swatch(e), ` ${e.name}`));
        if (result.status !== 'right') return el('tr', {}, head, el('td', { class: 'reason', colspan: columns.length }, el('b', { text: { fails: 'Fails', 'wrong result': 'Wrong result', 'does not compile': 'Does not compile' }[result.status] }), ` ${result.reason}`));
        return el('tr', {}, head, ...columns.map(([, number, text, second], i) => {
          if (number(result) === undefined) return el('td', { class: 'unknown', title: 'Compiles while it runs', text: '–' });
          const small = second?.(result);
          return el('td', {}, text(result), ...(small ? [el('small', { text: small })] : []));
        }));
      })));
  };

  $('programs-note').textContent = `Our own measurement, newest results of ${date(generatedAt)}`;
  $('programs-about').replaceChildren(`Every engine gets the same source, npm packages bundled into one file, and its result must be V8's. It is measured again only when the engine or the program changed. V8 runs along on the same machine every time, and start and running are relative to that, with the times below. The times are medians of five runs. Start is the time from the start of the process to the first line of the program. Memory is the peak while it runs. `,
    `A program in WebAssembly runs in Wasmtime ${wasmtime.replace('v', '')}, whose size counts as the runtime beside it; compiling includes Wasmtime's part. V8 has no separate compiling, so that column has plain times.`);
  segmented($('program'), list.map(({ program }) => [program, names[program]]), chosen, value => { chosen = value; details(); });
  return () => { overview(); details(); };
};
