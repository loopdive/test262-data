// Where the results of each engine come from: the footer's text and table.
import { $, date, el, number, percent } from './ui.js';

const names = list => new Intl.ListFormat('en').format(list.map(e => e.name));
const link = (href, text) => el('a', { href, text });

/** Fills the table with a row for every engine, whatever the filters say. Returns the text above it. */
export const sources = (summary, engines) => {
  const official = { generatedAt: summary.generatedAt, system: summary.system, files: summary.total, limits: '10 s, 1 GB', link: () => link('https://github.com/test262-fyi/data', 'test262.fyi') };
  const own = summary.runs.map(run => ({
    ...run, limits: '120 s, 3 GB',
    link: id => { const url = run.engines?.[id]?.runUrl ?? run.runUrl; return url ? link(url, 'our run') : 'our run'; },
  }));
  const runOf = e => own[e.run] ?? official;

  $('sources').replaceChildren(
    el('thead', {}, el('tr', {}, ...['Engine', 'Version', 'Source', 'test262', 'Tests', 'Limits for a test', 'Date', 'Machine'].map(text => el('th', { scope: 'col', text })))),
    el('tbody', {}, ...engines.map(e => {
      const run = runOf(e), commit = e.id === 'js2' && run.js2Commit;
      return el('tr', {}, el('th', { scope: 'row', text: e.name }),
        el('td', {}, commit ? link(`https://github.com/loopdive/js2/commit/${commit}`, e.version) : e.version),
        el('td', {}, run.link(e.id)),
        ...[(run.engines?.[e.id]?.test262 ?? summary.revision).slice(0, 7), e.ran ? number(run.files) : 'did not run', run.limits, date(run.generatedAt), run.system].map(text => el('td', { text })));
    })));

  if (!own.length) return [el('strong', { text: 'Official results of test262.fyi.' })];
  const ours = engines.filter(e => own[e.run]);
  const js2 = ours.find(e => e.id === 'js2');
  return [el('strong', { text: `Official results of test262.fyi, only ${names(ours)} ${ours.length > 1 ? 'are' : 'is'} from our own runs.` }),
    ` Within the official limits, js2 would pass ${percent(summary.times.engines.js2.withinLimits, runOf(js2).files)}.`];
};
