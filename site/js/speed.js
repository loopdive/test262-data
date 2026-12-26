// How long the engines take for a test, all measured in our own runs because test262.fyi does not have it.
import { $, el, engineCells, hideTip, number, ofV8, percent, processor, ranIn, REFERENCE, showTip, when } from './ui.js';

const duration = ms => (ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${ms >= 10 ? Math.round(ms) : ms.toFixed(1)} ms`);
const GITHUB = 'https://github.com/tc39/test262/blob/main/test/';

export const speed = (state, { summary }) => {
  const { times } = summary;
  const typical = (e, step) => times.engines[e.id]?.[step]?.median;

  /** What the bars show: for running the share of V8's time on the same machine, for compiling, which V8 has not, the time. */
  const shownValue = (e, step) => (step === 'run' && typical(e, step) !== undefined ? typical(e, step) / times.engines[e.id].v8 : typical(e, step));

  /** One chart for one step, with its own scale. */
  const chart = step => {
    // an engine without ahead-of-time compilation has no time for that step
    const rows = state.shown().filter(e => step === 'run' || typical(e, step) || (!times.engines[e.id] && e.groups.runs?.includes('aot'))).sort((a, b) => (shownValue(a, step) ?? Infinity) - (shownValue(b, step) ?? Infinity));
    const most = Math.max(...rows.map(e => shownValue(e, step) ?? 0));
    $(`speed-${step}`).replaceChildren(...rows.map((e, i) => {
      const { [step]: value, start, compile, files, version, measured } = times.engines[e.id] ?? {};
      const cells = engineCells(e, i + 1, value && measured.at ? `${when(measured.at)}, ${measured.systems.map(processor).join(' and ')}` : undefined);
      if (!value) return el('li', {}, ...cells, el('span', { class: 'none', text: e.experimental ? 'Not measured with flags' : 'Not measured yet' }));
      const line = el('i', { class: step === 'run' && !compile ? 'mixed' : step });
      line.style.width = `${(100 * shownValue(e, step)) / most}%`;
      return el('li', {
        onpointermove: event => showTip(event, el('strong', { text: e.name }), el('p', { text: `Half of the tests take less than ${duration(value.median)}` }),
          el('p', { text: `${duration(value.mean)} on average, over ${number(files)} tests` }), el('p', { text: `Version ${version}` }), ...(step === 'compile' && start ? [el('p', { text: `${duration(start.median)} of it is the start of the engine` })] : [])),
        onpointerleave: hideTip,
      }, ...cells, el('span', { class: 'bar' }, line), step === 'run' ? el('span', { class: 'v', text: ofV8(shownValue(e, step)) }, el('small', { text: duration(value.median) }))
        : el('span', { class: 'v', text: duration(value.median) }));
    }));
  };

  const draw = () => {
    chart('compile');
    chart('run');

    const slowest = times.engines.js2?.slowest ?? [];
    $('slowest').hidden = !slowest.length;
    $('slowest-table').replaceChildren(el('tr', {}, ...['Compiling', 'Running', 'Test'].map(text => el('th', { text }))),
      ...slowest.map(([file, compile, run]) => el('tr', {}, el('td', { text: duration(compile) }), el('td', { text: duration(run) }), el('td', {}, el('a', { href: GITHUB + file, text: file })))));
  };

  const js2 = state.engines.find(e => e.id === 'js2');
  $('start').textContent = duration(times.engines.js2.start.median);
  $('limits').textContent = `${percent(times.engines.js2.withinLimits, ranIn(summary, js2))} instead of ${percent(summary.pass[js2.index], ranIn(summary, js2))}`;
  $('speed-note').textContent = `Our own measurement, not from test262.fyi. Medians over the tests that both the engine and V8 pass, from a sample of ${number(times.files)}`;
  return draw;
};
