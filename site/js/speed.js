// How long the engines take for a test: only in our own runs, which measure it.
import { $, el, engineCells, hideTip, number, percent, ranIn, segmented, showTip } from './ui.js';

const duration = ms => (ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${ms >= 10 ? Math.round(ms) : ms.toFixed(1)} ms`);
const GITHUB = 'https://github.com/tc39/test262/blob/main/test/';

/** What an engine does during a test, each with its own colour in style.css. */
const PHASES = { start: 'Starting', compile: 'Compiling', run: 'Running', mixed: 'Compiling while running' };

export const speed = (state, { summary }) => {
  const { times } = summary;
  let step = 'both';

  /** The coloured parts of an engine's bar: [phase, ms]. Only js2 says how long it took to start. */
  const parts = ({ start, compile, run }) => {
    if (!compile) return [['mixed', run.median]];
    const compiling = start ? [['start', start.median], ['compile', compile.median - start.median]] : [['compile', compile.median]];
    return { both: [...compiling, ['run', run.median]], compile: compiling, run: [['run', run.median]] }[step];
  };

  const row = (e, i, most) => {
    const own = times.engines[e.id], value = own[step];
    if (!value) return el('li', {}, ...engineCells(e, i + 1), el('span', { class: 'none', text: 'Compiles while it runs, so it has no time of its own.' }));
    const phases = parts(own);
    const bar = el('span', { class: 'bar parts', role: 'img', 'aria-label': phases.map(([phase, ms]) => `${PHASES[phase]}: ${duration(ms)}`).join(', ') },
      ...phases.map(([phase, ms]) => {
        const part = el('i', { class: phase });
        part.style.flexGrow = ms;
        return part;
      }));
    bar.style.width = `${(100 * value.median) / most}%`;
    return el('li', {
      onpointermove: event => showTip(event, el('strong', { text: e.name }),
        ...phases.map(([phase, ms]) => el('div', {}, el('i', { class: phase }), PHASES[phase], el('b', { text: duration(ms) }))),
        el('p', { text: `Half of the tests take less than ${duration(value.median)}` }), el('p', { text: `${duration(value.mean)} on average` })),
      onpointerleave: hideTip,
    }, ...engineCells(e, i + 1), el('span', { class: 'track' }, bar), el('span', { class: 'v', text: duration(value.median) }));
  };

  const draw = () => {
    const rows = state.shown().filter(e => times.engines[e.id])
      .sort((a, b) => (times.engines[a.id][step]?.median ?? Infinity) - (times.engines[b.id][step]?.median ?? Infinity));
    const most = Math.max(...rows.map(e => times.engines[e.id][step]?.median ?? 0));
    const drawn = new Set(rows.filter(e => times.engines[e.id][step]).flatMap(e => parts(times.engines[e.id]).map(([phase]) => phase)));
    $('phases').replaceChildren(...Object.keys(PHASES).filter(phase => drawn.has(phase)).map(phase => el('span', {}, el('i', { class: phase }), PHASES[phase])));
    $('speed-board').replaceChildren(...rows.map((e, i) => row(e, i, most)));

    const slowest = times.engines.js2?.slowest ?? [];
    $('slowest').hidden = !slowest.length;
    $('slowest-table').replaceChildren(el('tr', {}, ...['Compiling', 'Running', 'Test'].map(text => el('th', { text }))),
      ...slowest.map(([file, compile, run]) => el('tr', {}, el('td', { text: duration(compile) }), el('td', { text: duration(run) }), el('td', {}, el('a', { href: GITHUB + file, text: file })))));
  };

  const js2 = state.engines.find(e => e.id === 'js2');
  $('limits').textContent = `${percent(times.engines.js2.withinLimits, ranIn(summary, js2))} instead of ${percent(summary.pass[js2.index], ranIn(summary, js2))}`;
  $('speed-note').textContent = `Our own measurement, not from test262.fyi. Median over the ${number(times.files)} tests that all of them pass`;
  segmented($('step'), [['both', 'Total'], ['compile', 'Compiling'], ['run', 'Running']], step, v => { step = v; draw(); });
  return draw;
};
