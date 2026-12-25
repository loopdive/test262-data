import { $, date, el, hideTip, number, percent, segmented, showTip, swatch } from './ui.js';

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
    const rows = state.shown().sort((a, b) => scope.pass[b.index] - scope.pass[a.index]);
    const most = Math.max(...rows.map(e => scope.total - scope.pass[e.index]));
    $('ranking-note').textContent = `${number(scope.total)} tests · ${date(summary.generatedAt)}`;
    $('board').replaceChildren(...rows.map((e, i) => {
      const pass = scope.pass[e.index], left = scope.total - pass;
      const bar = el('i', { class: e.experimental && 'exp', colour: e.colour });
      bar.style.width = `${100 * (measure === 'pass' ? pass / scope.total : left / most)}%`;
      return el('li', {
        onpointermove: event => showTip(event, el('strong', { text: e.name }), el('p', { text: `${number(pass)} pass, ${number(left)} fail` }), el('p', { text: `Version ${e.version}` })),
        onpointerleave: hideTip,
      }, el('span', { class: 'n', text: i + 1 }), el('span', { class: 'who' }, swatch(e), el('b', { text: e.name }), el('span', { text: e.about })),
      el('span', { class: 'bar' }, bar), el('span', { class: 'v', text: measure === 'pass' ? percent(pass, scope.total) : number(left) }));
    }), ...state.missing().map(e => {
      const last = lastResult(e.id);
      return el('li', {}, el('span', { class: 'n', text: '–' }), el('span', { class: 'who' }, swatch(e), el('b', { text: e.name }), el('span', { text: e.about })),
        el('span', { class: 'none', text: `No result in this run.${last ? ` ${percent(last.pass, last.total)} on ${date(last.day)}.` : ''}` }));
    }));
  };

  segmented($('area'), [['all', 'Everything'], ...Object.entries(areaNames).filter(([name]) => summary.areas.some(a => a.name === name))], area, v => { area = v; draw(); });
  segmented($('measure'), [['pass', 'Passing'], ['fail', 'Still failing']], measure, v => { measure = v; draw(); });
  return draw;
};
