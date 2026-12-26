// Where the results of each engine come from: the footer's text and table.
import { $, date, el, number, percent } from './ui.js';

const names = list => new Intl.ListFormat('en').format(list.map(e => e.name));
const link = (href, text) => el('a', { href, text });

/** Fills the table with a row for every engine, whatever the filters say. Returns the text above it. */
export const sources = (summary, engines) => {
  const official = { generatedAt: summary.generatedAt, system: summary.system, files: summary.total, link: () => link('https://github.com/test262-fyi/data', 'test262.fyi') };
  const own = summary.runs.map(run => ({
    ...run,
    link: id => { const url = run.engines?.[id]?.runUrl ?? run.runUrl; return url ? link(url, 'our run') : 'our run'; },
  }));
  const runOf = e => own[e.run] ?? official;
  /** Our runs go on for longer than the results count, and so tell what an engine would pass with more time and memory. */
  const unlimited = e => { const times = own[e.run] && summary.times.engines[e.id]; return times ? percent(times.unlimited, runOf(e).files) : 'not known'; };

  $('sources').replaceChildren(
    el('thead', {}, el('tr', {}, ...['Engine', 'Version', 'Source', 'test262', 'Tests', 'Passes with 120 s, 3 GB', 'Date', 'Machine'].map(text => el('th', { scope: 'col', text })))),
    el('tbody', {}, ...engines.map(e => {
      const run = runOf(e), commit = e.id === 'js2' && run.js2Commit;
      return el('tr', {}, el('th', { scope: 'row', text: e.name }),
        el('td', {}, commit ? link(`https://github.com/loopdive/js2/commit/${commit}`, e.version) : e.version),
        el('td', {}, run.link(e.id)),
        ...[(run.engines?.[e.id]?.test262 ?? summary.revision).slice(0, 7), e.ran ? number(run.files) : 'did not run', unlimited(e), date(run.generatedAt), run.system].map(text => el('td', { text })));
    })));

  if (!own.length) return [el('strong', { text: 'Official results of test262.fyi.' })];
  const ours = engines.filter(e => own[e.run]);
  return [el('strong', { text: `Official results of test262.fyi, only ${names(ours)} ${ours.length > 1 ? 'are' : 'is'} from our own runs.` }),
    ' For all of them a test counts as passed only within 10 seconds and 1 GB of memory.'];
};
