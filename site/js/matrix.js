// The table with one column per engine, used for folders, editions and features.
import { el, number, percent, swatch } from './ui.js';

const steps = [[1, 's5', '100%'], [0.99, 's4', '99% and more'], [0.95, 's3', '95% and more'], [0.8, 's2', '80% and more'], [0, 's1', 'below 80%']];

export const scale = node => node.replaceChildren(...steps.map(([, name, label]) => {
  const box = el('i');
  const strength = { s5: 58, s4: 42, s3: 27, s2: 13, s1: 0 }[name];
  box.style.background = `color-mix(in oklab, var(--pass) ${strength}%, var(--panel))`;
  return el('span', {}, box, label);
}));

const cell = (pass, total, label) => {
  const title = `${label}: ${number(pass)} of ${number(total)}`;
  if (total === 1) return el('td', { class: pass ? 's5' : 'no', title: `${label} ${pass ? 'passes' : 'fails'}`, text: pass ? '✓' : '✕' });
  const share = pass / total;
  return el('td', { class: steps.find(([from]) => share >= from)[1], title, text: percent(pass, total, share > 0.99 ? 1 : 0) });
};

/**
 * rows: { head: Node, total, pass[], group?: string }, in the order to show. `sort` is
 * { by: engine id or null, set(id) }; without it the column heads are plain text.
 */
export const matrix = (table, corner, engines, rows, sort) => {
  const header = el('tr', {}, el('th', { scope: 'col', text: corner }), el('th', { class: 'count-col', scope: 'col', text: 'Tests' }),
    ...engines.map(e => {
      const label = [swatch(e), e.short];
      return el('th', { scope: 'col', 'aria-sort': sort?.by === e.id && 'ascending' },
        sort ? el('button', { type: 'button', title: `Lowest ${e.name} results first`, onclick: () => sort.set(sort.by === e.id ? null : e.id) }, ...label) : el('span', { title: e.name }, ...label));
    }));
  const body = [];
  let group;
  for (const row of rows) {
    if (row.group && row.group !== group) {
      group = row.group;
      body.push(el('tr', { class: 'group' }, el('th', { scope: 'rowgroup', text: group }), el('td', { colspan: engines.length + 1 })));
    }
    body.push(el('tr', {}, el('th', { scope: 'row' }, row.head), el('td', { class: 'count-col', text: number(row.total) }),
      ...engines.map(e => cell(row.pass[e.index], row.total, e.name))));
  }
  table.replaceChildren(el('thead', {}, header), el('tbody', {}, ...body));
};

/** Orders rows by one engine's pass rate, lowest first, larger rows first among equals. */
export const lowestFirst = ({ index }) => (x, y) => x.pass[index] / x.total - y.pass[index] / y.total || y.total - x.total;
