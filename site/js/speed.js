// How long the engines take for a test: only in our own runs, which measure it.
import { $, el, hideTip, number, percent, segmented, showTip, swatch } from './ui.js';

const duration = ms => (ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${ms >= 10 ? Math.round(ms) : ms.toFixed(1)} ms`);
const GITHUB = 'https://github.com/tc39/test262/blob/main/test/';

export const speed = (state, { summary: { times, total, pass } }) => {
  let step = 'both';

  const row = (e, i, most) => {
    const own = times.engines[e.id], value = own[step];
    const who = [el('span', { class: 'n', text: i + 1 }), el('span', { class: 'who' }, swatch(e), el('b', { text: e.name }), el('span', { text: e.about }))];
    if (!value) return el('li', {}, ...who, el('span', { class: 'none', text: 'Compiles while it runs, so it has no time of its own.' }));
    const bar = el('i', { colour: e.colour });
    bar.style.width = `${(100 * value.median) / most}%`;
    return el('li', {
      onpointermove: event => showTip(event, el('strong', { text: e.name }), el('p', { text: `Half of the tests take less than ${duration(value.median)}` }), el('p', { text: `${duration(value.mean)} on average` })),
      onpointerleave: hideTip,
    }, ...who, el('span', { class: 'bar' }, bar), el('span', { class: 'v', text: duration(value.median) }));
  };

  const draw = () => {
    const rows = state.shown().filter(e => times.engines[e.id])
      .sort((a, b) => (times.engines[a.id][step]?.median ?? Infinity) - (times.engines[b.id][step]?.median ?? Infinity));
    const most = Math.max(...rows.map(e => times.engines[e.id][step]?.median ?? 0));
    $('speed-board').replaceChildren(...rows.map((e, i) => row(e, i, most)));
    $('limits').replaceChildren(...rows.flatMap((e, i) => [i ? ' ' : '', el('b', { text: `${e.name} ${percent(times.engines[e.id].withinLimits, total)}` }), ` instead of ${percent(pass[e.index], total)}.`]));

    const slowest = times.engines.js2?.slowest ?? [];
    $('slowest').hidden = !slowest.length;
    $('slowest-table').replaceChildren(el('tr', {}, ...['Compiling', 'Running', 'Test'].map(text => el('th', { text }))),
      ...slowest.map(([file, compile, run]) => el('tr', {}, el('td', { text: duration(compile) }), el('td', { text: duration(run) }), el('td', {}, el('a', { href: GITHUB + file, text: file })))));
  };

  $('speed-note').textContent = `Median over the ${number(times.files)} tests that every engine passes`;
  segmented($('step'), [['both', 'Both'], ['compile', 'Compiling'], ['run', 'Running']], step, v => { step = v; draw(); });
  return draw;
};
