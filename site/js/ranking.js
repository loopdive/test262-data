import { $, date, el, engineCells, hideTip, number, ofReference, percent, REFERENCE, ranIn, segmented, share, showTip, size, sumOf } from './ui.js';

const areaNames = { language: 'Language', 'built-ins': 'Built-ins', intl402: 'Intl', annexB: 'Annex B', staging: 'Staging' };

/** What js2 counts on its own website: neither Intl nor the tests that test262 has not taken over yet. */
const CORE = ['language', 'built-ins', 'annexB'];

/** The measures that are sizes: of a program of one line, and of what it needs beside it to run. */
const sizes = {
  module: ['Module size', result => size(result.module), result => (result.runtime ? `+ ${size(result.runtime)} runtime` : 'no runtime')],
  runtime: ['Runtime size', result => (result.runtime ? size(result.runtime) : 'none'), result => `+ ${size(result.module)} module`],
};

export const ranking = (state, { summary, history, programs }) => {
  const small = programs?.programs.find(x => x.program === 'hello')?.engines;
  let area = 'all', measure = 'pass';
  const lastResult = id => {
    const i = history.series[id]?.findLastIndex(v => v !== null) ?? -1;
    if (i < 0) return null;
    return { day: history.days[i], pass: history.series[id][i], total: history.totals[i] };
  };

  /** Smallest first. An engine with flags on is the same program as without them. */
  const drawSizes = () => {
    const [, text, second] = sizes[measure];
    const resultOf = e => { const result = small[e.id.replace(/_exp$/, '')]; return result?.status === 'right' ? result : undefined; };
    const value = e => resultOf(e)?.[measure] ?? Infinity;
    const rows = [...state.shown(), ...state.missing()].sort((a, b) => value(a) - value(b));
    const most = Math.max(...rows.map(value).filter(Number.isFinite));
    $('ranking-note').textContent = 'A program of one line and what it needs beside it to run, smallest first';
    $('board').replaceChildren(...rows.map((e, i) => {
      const result = resultOf(e);
      if (!result) return el('li', {}, ...engineCells(e, '–'), el('span', { class: 'none', text: 'Not measured yet' }));
      const bar = el('i', { colour: e.colour });
      bar.style.width = `${(100 * value(e)) / most}%`;
      return el('li', {}, ...engineCells(e, i + 1, result.compile ? undefined : 'runs the source itself'), el('span', { class: 'bar' }, bar), el('span', { class: 'v', text: text(result) }, el('small', { text: second(result) })));
    }));
  };

  const draw = () => {
    $('area').hidden = measure in sizes;
    if (measure in sizes) return drawSizes();
    const scope = sumOf(summary.areas.filter(({ name }) => area === 'all' || (area === 'core' ? CORE.includes(name) : name === area)));
    const rows = state.shown().sort((a, b) => share(scope, b) - share(scope, a));
    const sampled = e => ranIn(scope, e) < scope.total;
    const most = Math.max(...rows.filter(e => !sampled(e)).map(e => scope.total - scope.pass[e.index]));
    $('ranking-note').textContent = `${number(scope.total)} tests · ${date(summary.generatedAt)}`;
    $('board').replaceChildren(...rows.map((e, i) => {
      const pass = scope.pass[e.index], total = ranIn(scope, e), left = total - pass;
      const cells = engineCells(e, i + 1, e.run >= 0 ? `our run, ${sampled(e) ? `${number(total)} of the tests` : 'all tests'}` : undefined);
      // the failures in a sample can't be compared with those in all tests
      if (!total || (sampled(e) && measure === 'fail')) return el('li', {}, ...cells, el('span', { class: 'none', text: total ? `${number(left)} of the ${number(total)} tests in our sample` : 'None of these tests are in our sample.' }));
      const bar = el('i', { class: e.experimental && 'exp', colour: e.colour });
      bar.style.width = `${100 * (measure === 'pass' ? pass / total : left / most)}%`;
      return el('li', {
        onpointermove: event => showTip(event, el('strong', { text: e.name }), el('p', { text: `${number(pass)} pass, ${number(left)} fail` }), ...(e.id === REFERENCE ? [] : [el('p', { text: `Passes ${ofReference(scope, e)} of the tests that V8 passes` })]),
          el('p', { text: `Version ${e.version}` }), el('p', { text: e.run >= 0 ? 'From our own run' : 'Official result of test262.fyi' })),
        onpointerleave: hideTip,
      }, ...cells,
      el('span', { class: 'bar' }, bar), el('span', { class: 'v', text: measure === 'pass' ? percent(pass, total) : number(left) },
        el('small', { text: e.id === REFERENCE ? 'reference' : `${ofReference(scope, e)} of V8` })));
    }), ...state.missing().map(e => {
      const last = lastResult(e.id);
      return el('li', {}, ...engineCells(e, '–'),
        el('span', { class: 'none', text: `No result in this run.${last ? ` ${percent(last.pass, last.total)} on ${date(last.day)}.` : ''}` }));
    }));
  };

  segmented($('area'), [['all', 'Everything'], ['core', 'Without Intl and staging'], ...Object.entries(areaNames).filter(([name]) => summary.areas.some(a => a.name === name))], area, v => { area = v; draw(); });
  segmented($('measure'), [['pass', 'Passing'], ['fail', 'Still failing'], ...(small ? Object.entries(sizes).map(([key, [title]]) => [key, title]) : [])], measure, v => { measure = v; draw(); });
  return draw;
};
