import { $, date, el, engineCells, hideTip, number, percent, ranIn, segmented, share, showTip } from './ui.js';

const areaNames = { language: 'Language', 'built-ins': 'Built-ins', intl402: 'Intl', annexB: 'Annex B', staging: 'Staging' };

export const ranking = (state, { summary, history }) => {
  let area = 'all', measure = 'pass';
  const lastResult = id => {
    const i = history.series[id]?.findLastIndex(v => v !== null) ?? -1;
    if (i < 0) return null;
    return { day: history.days[i], pass: history.series[id][i], total: history.totals[i] };
  };

  const draw = () => {
    const scope = area === 'all' ? summary : summary.areas.find(a => a.name === area);
    const rows = state.shown().sort((a, b) => share(scope, b) - share(scope, a));
    const sampled = e => ranIn(scope, e) < scope.total;
    const most = Math.max(...rows.filter(e => !sampled(e)).map(e => scope.total - scope.pass[e.index]));
    $('ranking-note').textContent = `${number(scope.total)} tests · ${date(summary.generatedAt)}`;
    $('board').replaceChildren(...rows.map((e, i) => {
      const pass = scope.pass[e.index], total = ranIn(scope, e), left = total - pass;
      const cells = engineCells(e, i + 1, e.own ? `our run, ${sampled(e) ? `${number(total)} of the tests` : 'all tests'}` : undefined);
      // the failures in a sample can't be compared with those in all tests
      if (!total || (sampled(e) && measure === 'fail')) return el('li', {}, ...cells, el('span', { class: 'none', text: total ? `${number(left)} of the ${number(total)} tests in our sample` : 'None of these tests are in our sample.' }));
      const bar = el('i', { class: e.experimental && 'exp', colour: e.colour });
      bar.style.width = `${100 * (measure === 'pass' ? pass / total : left / most)}%`;
      return el('li', {
        onpointermove: event => showTip(event, el('strong', { text: e.name }), el('p', { text: `${number(pass)} pass, ${number(left)} fail` }), el('p', { text: `Version ${e.version}` }), el('p', { text: e.own ? 'From our own run' : 'Official result of test262.fyi' })),
        onpointerleave: hideTip,
      }, ...cells,
      el('span', { class: 'bar' }, bar), el('span', { class: 'v', text: measure === 'pass' ? percent(pass, total) : number(left) }));
    }), ...state.missing().map(e => {
      const last = lastResult(e.id);
      return el('li', {}, ...engineCells(e, '–'),
        el('span', { class: 'none', text: `No result in this run.${last ? ` ${percent(last.pass, last.total)} on ${date(last.day)}.` : ''}` }));
    }));
  };

  segmented($('area'), [['all', 'Everything'], ...Object.entries(areaNames).filter(([name]) => summary.areas.some(a => a.name === name))], area, v => { area = v; draw(); });
  segmented($('measure'), [['pass', 'Passing'], ['fail', 'Still failing']], measure, v => { measure = v; draw(); });
  return draw;
};
