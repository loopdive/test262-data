// Where the results of each engine come from: the footer's table.
import { $, date, el, number } from './ui.js';

const link = (href, text) => el('a', { href, text });

/** Fills the table with a row for every engine, whatever the filters say. */
export const drawSources = (summary, engines) => {
  const official = { generatedAt: summary.generatedAt, system: summary.system, files: summary.total };
  const source = (e, run) => {
    if (run === official) return link('https://github.com/test262-fyi/data', 'test262.fyi');
    const url = run.engines?.[e.id]?.runUrl ?? run.runUrl;
    return url ? link(url, 'this page') : 'this page';
  };

  $('sources').replaceChildren(
    el('thead', {}, el('tr', {}, ...['Runtime', 'Version', 'Run by', 'test262', 'Tests', 'Date', 'Machine'].map(text => el('th', { scope: 'col', text })))),
    el('tbody', {}, ...engines.filter(e => !e.experimental).sort((a, b) => a.name.localeCompare(b.name)).map(e => {
      const run = summary.runs[e.run] ?? official;
      return el('tr', {}, el('th', { scope: 'row', text: e.name }), el('td', { text: e.version }), el('td', {}, source(e, run)),
        ...[(run.engines?.[e.id]?.test262 ?? summary.revision).slice(0, 7), e.ran ? number(run.files) : 'did not run', date(run.generatedAt), run.system].map(text => el('td', { text })));
    })));
};
