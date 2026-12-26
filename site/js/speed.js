// How long the engines take for a test, all measured in our own runs because test262.fyi does not have it.
import { $, el, engineCells, hideTip, number, percent, ranIn, REFERENCE, showTip } from './ui.js';

const duration = ms => (ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${ms >= 10 ? Math.round(ms) : ms.toFixed(1)} ms`);
const GITHUB = 'https://github.com/tc39/test262/blob/main/test/';

export const speed = (state, { summary }) => {
  const { times } = summary;
  const typical = (e, step) => times.engines[e.id]?.[step]?.median;

  /** One chart for one step, with its own scale: running takes a thousandth of the time of compiling. */
  const chart = step => {
    // an engine without ahead-of-time compilation has no time for that step
    const rows = state.shown().filter(e => step === 'run' || typical(e, step) || (!times.engines[e.id] && e.groups.runs?.includes('aot'))).sort((a, b) => (typical(a, step) ?? Infinity) - (typical(b, step) ?? Infinity));
    const most = Math.max(...rows.map(e => typical(e, step) ?? 0));
    $(`speed-${step}`).replaceChildren(...rows.map((e, i) => {
      const { [step]: value, start, compile, v8, files, version } = times.engines[e.id] ?? {};
      const cells = engineCells(e, i + 1, step === 'run' && value && !compile ? 'includes compiling' : undefined);
      if (!value) return el('li', {}, ...cells, el('span', { class: 'none', text: e.experimental ? 'Not measured with flags' : 'Not measured yet' }));
      const line = el('i', { class: step === 'run' && !compile ? 'mixed' : step });
      line.style.width = `${(100 * value.median) / most}%`;
      return el('li', {
        onpointermove: event => showTip(event, el('strong', { text: e.name }), el('p', { text: `Half of the tests take less than ${duration(value.median)}` }),
          el('p', { text: `${duration(value.mean)} on average, over ${number(files)} tests` }), el('p', { text: `Version ${version}` }), ...(step === 'compile' && start ? [el('p', { text: `${duration(start.median)} of it is the start of the engine` })] : [])),
        onpointerleave: hideTip,
      }, ...cells, el('span', { class: 'bar' }, line), el('span', { class: 'v', text: duration(value.median) },
        // V8 compiles while it runs, so there is nothing to compare compiling with
        ...(step === 'run' ? [el('small', { text: e.id === REFERENCE ? 'reference' : `${(value.median / v8).toFixed(1)} × V8` })] : [])));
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
  $('speed-note').textContent = `Our own measurement, not from test262.fyi. Median over the tests that both the engine and V8 pass, from a sample of ${number(times.files)}`;
  return draw;
};
