// The editions table and the features table.
import { $, el, number, segmented } from './ui.js';
import { lowestFirst, matrix, scale } from './matrix.js';

export const editions = (state, { summary }) => {
  let mode = 'new';
  const upTo = () => {
    const sum = { total: 0, ownTotal: 0, pass: summary.engines.map(() => 0) };
    return summary.editions.map(({ name, total, ownTotal = 0, pass }) => {
      sum.total += total;
      sum.ownTotal += ownTotal;
      pass.forEach((n, i) => { sum.pass[i] += n; });
      return { name, total: sum.total, ownTotal: sum.ownTotal, pass: [...sum.pass] };
    });
  };
  const draw = () => matrix($('edition-table'), 'Edition', state.shown(),
    (mode === 'new' ? summary.editions : upTo()).map(e => ({ ...e, head: el('span', { text: mode === 'new' ? e.name : `Up to ${e.name}` }) })).reverse());
  segmented($('edition-mode'), [['new', 'New in the edition'], ['all', 'Everything up to it']], mode, v => { mode = v; draw(); });
  scale($('scale'));
  return draw;
};

export const features = (state, { summary }) => {
  const first = 40;
  let kind = 'all', query = '', limit = first, sortBy = null;
  const stage = f => (f.stage === undefined ? 'In the language' : f.stage === 0 ? 'Proposal, stage unknown' : f.stage === 4 ? 'Stage 4, finished' : `Stage ${f.stage} proposal`);
  const tidy = name => name.replace(/^ECMA-402 Proposal: |^Proposal |['`]| Proposal$/g, '');
  const ordered = [...summary.features].sort((a, b) => (b.stage ?? 0) - (a.stage ?? 0) || b.total - a.total);
  const draw = () => {
    const found = ordered.filter(f => (kind === 'all' || (kind === 'proposals') === (f.stage !== undefined)) && `${f.feature} ${f.name ?? ''} ${f.about ?? ''}`.toLowerCase().includes(query.toLowerCase()));
    const rows = found.map(f => ({
      total: f.total, ownTotal: f.ownTotal, pass: f.pass, group: sortBy ? undefined : stage(f),
      head: f.stage === undefined ? el('span', { title: f.feature, text: f.feature })
        : el('span', {}, el('a', { href: f.link, text: tidy(f.name) }), el('small', { title: f.about, text: f.about })),
    }));
    if (sortBy) rows.sort(lowestFirst(state.engines.find(e => e.id === sortBy)));
    matrix($('feature-table'), rows.length ? 'Feature' : 'No features match', state.shown(), rows.slice(0, limit), { by: sortBy, set: id => { sortBy = id; draw(); } });
    $('feature-more').hidden = rows.length <= limit;
    $('feature-more').textContent = `Show all ${number(rows.length)}`;
  };
  $('features-note').textContent = `${summary.features.length} features tagged in test262, ${summary.features.filter(f => f.stage < 4).length} still proposals`;
  segmented($('feature-kind'), [['all', 'All'], ['proposals', 'Proposals'], ['language', 'In the language']], kind, v => { kind = v; limit = first; draw(); });
  $('feature-search').oninput = event => { query = event.target.value; limit = first; draw(); };
  $('feature-more').onclick = () => { limit = Infinity; draw(); };
  return draw;
};
