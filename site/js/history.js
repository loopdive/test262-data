import { $, date, el, hideTip, number, percent, segmented, showTip, svg } from './ui.js';
import { describe } from './engines.js';

const DAY = 864e5;
/** A line is interrupted when an engine has no result for longer than this. */
const LONGEST_GAP = 45;

export const historyChart = (state, { summary, history }) => {
  const chart = $('chart');
  const times = history.days.map(d => Date.parse(d));
  const last = times.length - 1;
  const current = new Set(summary.engines.map(e => e.id));
  const retired = Object.keys(history.series).filter(id => !current.has(id) && history.series[id].some(v => v !== null)).map(describe);
  let range = 0;

  const rate = (id, i) => (history.series[id][i] === null ? null : (100 * history.series[id][i]) / history.totals[i]);
  const firstDay = () => (range ? times.findIndex(t => t >= times[last] - range * DAY) : 0);
  const lines = () => [...state.shown(), ...state.missing(), ...($('retired').checked ? retired : [])].filter(({ id }) => history.series[id]);

  const draw = () => {
    const width = chart.clientWidth, height = chart.clientHeight;
    if (!width) return;
    const narrow = width < 600;
    const from = firstDay();
    const plot = { left: 44, right: width - (narrow ? 100 : 150), top: 18, bottom: height - 34 };
    const drawn = lines().map(engine => {
      const points = [];
      for (let i = from; i <= last; i++) { const y = rate(engine.id, i); if (y !== null) points.push([i, y]); }
      return { engine, points };
    }).filter(line => line.points.length);
    if (!drawn.length) { chart.replaceChildren(); return table(); }
    const lowest = Math.min(...drawn.flatMap(line => line.points.map(p => p[1])));
    const step = lowest > 90 ? 2 : lowest > 75 ? 5 : lowest > 50 ? 10 : 20;
    const floor = Math.floor(lowest / step) * step;
    const x = i => plot.left + ((times[i] - times[from]) / (times[last] - times[from])) * (plot.right - plot.left);
    const y = v => plot.bottom - ((v - floor) / (100 - floor)) * (plot.bottom - plot.top);
    const parts = [];

    for (let v = floor; v <= 100; v += step) parts.push(svg('line', { class: 'grid', x1: plot.left, x2: plot.right, y1: y(v), y2: y(v) }), svg('text', { x: plot.left - 8, y: y(v) + 4, 'text-anchor': 'end' }, `${v}%`));
    const months = range === 90 ? 1 : range ? 3 : narrow ? 12 : 6;
    const tick = new Date(times[from]);
    tick.setUTCDate(1);
    for (tick.setUTCMonth(tick.getUTCMonth() + 1); +tick <= times[last]; tick.setUTCMonth(tick.getUTCMonth() + 1)) {
      if (tick.getUTCMonth() % months) continue;
      const at = plot.left + ((tick - times[from]) / (times[last] - times[from])) * (plot.right - plot.left);
      if (at > plot.right - 20) continue;
      const label = tick.toLocaleDateString('en-GB', { timeZone: 'UTC', ...(!(narrow && !range) && { month: 'short' }), ...(!range && { year: 'numeric' }) });
      parts.push(svg('text', { x: at, y: height - 12, 'text-anchor': at < plot.left + 24 ? 'start' : 'middle' }, label));
    }

    // Quiet engines first, so that the coloured lines lie on top.
    for (const { engine, points } of [...drawn].sort((a, b) => b.engine.quiet - a.engine.quiet)) {
      let d = '', before = -Infinity;
      for (const [i, v] of points) {
        d += `${times[i] - before > LONGEST_GAP * DAY ? 'M' : 'L'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`;
        before = times[i];
      }
      parts.push(svg('path', { d, stroke: engine.colour, class: engine.quiet ? 'quiet' : '', ...(engine.experimental && { 'stroke-dasharray': '5 4' }) }));
    }

    // Names at the line ends, moved apart and tied to their line with a thin leader.
    const ends = drawn.map(({ engine, points }) => ({ engine, i: points.at(-1)[0], at: y(points.at(-1)[1]) })).sort((a, b) => a.at - b.at);
    const spacing = Math.min(17, (plot.bottom - plot.top + 14) / ends.length);
    ends.forEach((end, k) => { end.label = Math.max(end.at, k ? ends[k - 1].label + spacing : plot.top); });
    for (let k = ends.length - 1, limit = plot.bottom + 4; k >= 0; k--, limit = ends[k + 1].label - spacing) ends[k].label = Math.min(ends[k].label, limit);
    for (const { engine, i, at, label } of ends) parts.push(
      svg('path', { class: 'lead', d: `M${x(i) + 5} ${at}L${plot.right + 8} ${at}L${plot.right + 20} ${label}` }),
      svg('circle', { cx: x(i), cy: at, r: 4, fill: engine.colour, stroke: 'var(--panel)', 'stroke-width': 2 }),
      svg('text', { class: 'name', x: plot.right + 25, y: label + 4 }, narrow ? engine.short : engine.name));

    const cross = svg('line', { class: 'cross', y1: plot.top, y2: plot.bottom, visibility: 'hidden' });
    chart.replaceChildren(...parts, cross);
    chart.onpointermove = event => {
      const px = event.clientX - chart.getBoundingClientRect().left;
      const wanted = times[from] + ((px - plot.left) / (plot.right - plot.left)) * (times[last] - times[from]);
      let i = from;
      while (i < last && Math.abs(times[i + 1] - wanted) <= Math.abs(times[i] - wanted)) i++;
      cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.setAttribute('visibility', 'visible');
      const values = drawn.map(({ engine }) => [engine, history.series[engine.id][i]]).filter(([, v]) => v !== null).sort((a, b) => b[1] - a[1]);
      showTip(event, el('p', { text: date(times[i]) }), ...values.map(([engine, v]) => el('div', {}, el('i', { colour: engine.colour }), engine.name, el('b', { text: percent(v, history.totals[i]) }))));
    };
    chart.onpointerleave = () => { hideTip(); cross.setAttribute('visibility', 'hidden'); };
    $('history-note').textContent = `Pass rate, ${date(times[from])} to ${date(times[last])}`;
    table();
  };

  const table = () => {
    const yearAgo = times.findLastIndex(t => t <= times[last] - 365 * DAY);
    const nearest = (id, start) => { for (let i = start; i >= 0; i--) if (history.series[id][i] !== null) return i; return -1; };
    const at = (id, i) => (i < 0 ? '–' : `${percent(history.series[id][i], history.totals[i])}`);
    $('history-table').replaceChildren(
      el('tr', {}, ...['Engine', 'First result', 'Pass rate then', 'One year ago', 'Latest', 'Latest result'].map(text => el('th', { scope: 'col', text }))),
      ...lines().map(({ id, name }) => {
        const first = history.series[id].findIndex(v => v !== null), latest = nearest(id, last);
        return el('tr', {}, el('th', { scope: 'row', text: name }), ...[date(times[first]), at(id, first), at(id, nearest(id, yearAgo)), at(id, latest), date(times[latest])].map(text => el('td', { text })));
      }));
  };

  segmented($('range'), [[0, 'Since 2023'], [365, 'One year'], [90, '90 days']], range, v => { range = v; draw(); });
  $('retired').onchange = draw;
  new ResizeObserver(draw).observe(chart);
  $('method').textContent = `${number(history.days.length)} daily runs since ${date(times[0])}.${history.dropped ? ` ${history.dropped} results where an engine's run broke (it passed almost nothing, or far less than before and after) are left out of the history chart.` : ''}${summary.runs[0]?.partial ? ' js2 is not in the chart, because only full runs count there.' : ''}`;
  return draw;
};
