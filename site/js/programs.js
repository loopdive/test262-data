// What the engines need to compile and run programs made of npm packages: view/programs.json, from fork/bench.
import { $, date, el, REFERENCE, segmented, swatch } from './ui.js';
import { describe } from './engines.js';

const names = { hello: 'One line', acorn: 'Acorn', eslint: 'ESLint', lodash: 'lodash', marked: 'marked', prettier: 'Prettier', react: 'React', typescript: 'TypeScript', zod: 'zod' };
const order = Object.keys(names);

const duration = ms => (ms >= 10_000 ? `${Math.round(ms / 1000)} s` : ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : ms >= 10 ? `${Math.round(ms)} ms` : `${ms.toFixed(1)} ms`);
const size = bytes => (bytes >= 1e7 ? `${Math.round(bytes / 1e6)} MB` : bytes >= 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : bytes >= 1000 ? `${Math.round(bytes / 1000)} kB` : `${bytes} B`);
const times = (value, reference) => (reference ? `${value / reference < 10 ? (value / reference).toFixed(1) : Math.round(value / reference)} × V8` : '');
const running = result => result.load + result.work;

/** The columns of the table about one program: [ title, value to sort by, text, second line ]. */
const columns = [
  ['Compiling', r => r.compile, r => duration(r.compile)],
  ['Start', r => r.start, r => duration(r.start), (r, v8) => times(r.start, v8.start)],
  ['Running', running, r => duration(running(r)), (r, v8) => times(running(r), running(v8))],
  ['Memory', r => r.memory, r => size(r.memory * 1024), (r, v8) => times(r.memory, v8.memory)],
  ['Module', r => r.module, r => size(r.module), r => `${size(r.compressed)} gzip`],
  ['Runtime beside it', r => r.runtime, r => (r.runtime ? size(r.runtime) : 'none')],
];

export const programs = (state, { programs: { programs: list, versions, js2Commit, generatedAt, runUrl } }) => {
  list = list.filter(x => x.program in names).sort((a, b) => order.indexOf(a.program) - order.indexOf(b.program));
  const ids = Object.keys(list[0].engines);
  let chosen = (list.find(x => x.program === 'acorn') ?? list[0]).program, sortBy = 2;
  const engines = () => ids.map(describe).filter(state.visible);

  /** Which program works with which engine, and how long it runs. */
  const overview = () => $('programs-overview').replaceChildren(
    el('thead', {}, el('tr', {}, el('th', { scope: 'col', text: 'Running, compared with V8' }), ...engines().map(e => el('th', { scope: 'col' }, el('span', { title: e.name }, swatch(e), e.short))))),
    el('tbody', {}, ...list.filter(x => x.program !== 'hello').map(({ program, engines: results }) => el('tr', {}, el('th', { scope: 'row', text: names[program] }),
      ...engines().map(({ id, name }) => {
        const result = results[id];
        if (result.status !== 'right') return el('td', { class: 'no', title: `${name} ${result.status}: ${result.reason}`, text: result.status === 'wrong result' ? 'wrong' : result.status === 'fails' ? 'fails' : 'not built' });
        const ratio = running(result) / running(results[REFERENCE]);
        return el('td', { class: ratio <= 1.2 ? 's5' : ratio <= 2 ? 's4' : ratio <= 5 ? 's3' : ratio <= 15 ? 's2' : 's1', title: `${name}: ${duration(running(result))}`, text: id === REFERENCE ? duration(running(result)) : `${ratio < 10 ? ratio.toFixed(1) : Math.round(ratio)}×` });
      })))));

  /** Everything about one program. */
  const details = () => {
    const { engines: results } = list.find(x => x.program === chosen);
    const v8 = results[REFERENCE];
    const value = id => (results[id].status === 'right' ? columns[sortBy][1](results[id]) ?? 0 : Infinity);
    $('programs-details').replaceChildren(
      el('thead', {}, el('tr', {}, el('th', { scope: 'col', text: 'Engine' }), ...columns.map(([title], i) => el('th', { scope: 'col', 'aria-sort': i === sortBy && 'ascending' },
        el('button', { type: 'button', title: `Lowest ${title.toLowerCase()} first`, text: title, onclick: () => { sortBy = i; details(); } }))))),
      el('tbody', {}, ...engines().sort((a, b) => value(a.id) - value(b.id)).map(e => {
        const result = results[e.id];
        const head = el('th', { scope: 'row' }, el('span', { title: e.about }, swatch(e), ` ${e.name}`));
        if (result.status !== 'right') return el('tr', {}, head, el('td', { class: 'reason', colspan: columns.length }, el('b', { text: { fails: 'Fails', 'wrong result': 'Wrong result', 'does not compile': 'Does not compile' }[result.status] }), ` ${result.reason}`));
        return el('tr', {}, head, ...columns.map(([, number, text, second], i) => {
          if (number(result) === undefined) return el('td', { class: 'unknown', title: 'Compiles while it runs', text: '–' });
          const small = i === 4 && !result.compile ? 'the source itself' : e.id === REFERENCE && i !== 4 ? '' : second?.(result, v8);
          return el('td', {}, text(result), ...(small ? [el('small', { text: small })] : []));
        }));
      })));
  };

  const js2 = `js2 is at commit ${js2Commit.slice(0, 7)}`;
  $('programs-note').textContent = `Our own measurement, ${date(generatedAt)}`;
  $('programs-about').replaceChildren(`Every engine gets the same source, npm packages bundled into one file, on the same machine, and its result must be V8's. The times are medians of five runs. Start is the time from the start of the process to the first line of the program. Memory is the peak while it runs. `,
    `A program in WebAssembly runs in Wasmtime ${versions.wasmtime}, whose size counts as the runtime beside it; compiling includes Wasmtime's part. ${js2}. `, el('a', { href: runUrl, text: 'See the run' }), '.');
  segmented($('program'), list.map(({ program }) => [program, names[program]]), chosen, value => { chosen = value; details(); });
  return () => { overview(); details(); };
};
