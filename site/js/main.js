import { $, date, el, number, ofReference, percent, ranIn, REFERENCE, segmented, share, sumOf, swatch } from './ui.js';
import { describe } from './engines.js';
import { engineFilter } from './filters.js';
import { ranking } from './ranking.js';
import { programs } from './programs.js';
import { speed } from './speed.js';
import { historyChart } from './history.js';
import { loadTests, testViews } from './tests.js';
import { editions, features } from './coverage.js';

const get = async name => {
  const response = await fetch(`view/${name}.json`);
  if (!response.ok) throw new Error(`${name}.json: ${response.status}`);
  return response.json();
};

const [summary, history, measured] = await Promise.all([get('summary'), get('history'), get('programs').catch(() => null)]); // there may be no programs yet
const data = { summary, history, programs: measured };

// Which engines the whole page shows. An engine that passed nothing did not run.
const engines = summary.engines.map(({ id, version }, index) => ({ ...describe(id), version, index, ran: summary.pass[index] > 0, run: summary.runs.findIndex(run => run.ids.includes(id)) }))
  .sort((a, b) => share(summary, b) - share(summary, a));
const hidden = new Set();
let withFlags = false;
const matches = engineFilter(() => { drawChips(); drawAll(); });
// V8 is there whatever the filters say, because the others are compared with it.
const available = () => engines.filter(e => (withFlags || !e.experimental) && (e.id === REFERENCE || matches(e.groups)));
const state = {
  engines,
  shown: () => available().filter(e => e.ran && !hidden.has(e.id)),
  /** For an engine that has other results than those of test262. The tiers of V8 go with V8. */
  visible: ({ id, groups }) => (id.startsWith(REFERENCE) ? !hidden.has(REFERENCE) : !hidden.has(id) && matches(groups)),
  missing: () => available().filter(e => !e.ran && !hidden.has(e.id)),
};

const score = e => percent(summary.pass[e.index], ranIn(summary, e));
$('total').textContent = number(summary.total);
$('run').textContent = `${engines.length} engines · ${date(summary.generatedAt)}`;
const everything = sumOf(summary.areas);
const compared = engines.filter(e => e.ran && ['js2', 'porffor'].includes(e.id)).map(e => `${e.name} passes ${ofReference(everything, e)}`);
$('finding').append(el('b', { text: 'Ahead-of-time compilers for JavaScript and TypeScript, compared with V8' }), `, the engine in Chrome and Node.js. V8 passes ${score(engines.find(e => e.id === REFERENCE))} of test262, the official test suite. Of the tests that V8 passes, ${compared.join(' and ')}.`);
if (summary.runs.length) {
  const [{ runUrl, js2Commit, partial, files, generatedAt, system }, others] = summary.runs;
  const js2 = engines.find(e => e.id === 'js2'), { id, name } = js2;
  const list = ids => new Intl.ListFormat('en').format(ids.map(x => describe(x).name));
  $('own-run').replaceChildren(el('strong', { text: `Official results of test262.fyi, only ${list([id, ...(others?.ids ?? [])])} ${others ? 'are from our own runs' : 'is from our own run'}.` }),
    ` Official: ${date(summary.generatedAt)}, on ${summary.system}. ${name}: ${date(generatedAt)}, on ${system}, ${partial ? `only a sample of ${number(files)} of the ${number(summary.total)} tests` : 'all tests'}, with 120 seconds and 3 GB for a test instead of 10 seconds and 1 GB. Within the official limits it would pass ${percent(summary.times.engines[id].withinLimits, files)}. Both use test262 revision ${summary.revision}. `,
    `${name} at commit `, el('a', { href: `https://github.com/loopdive/js2/commit/${js2Commit}`, text: js2Commit.slice(0, 7) }), '. ',
    ...(runUrl ? [el('a', { href: runUrl, text: 'See the run' }), '. '] : []),
    ...(others ? [`${list(others.ids)}: a sample of ${number(others.files)} tests, every ${others.every}th, with the limits of our runs. They run again when their version or test262 changes.`] : []));
  $('own-run').hidden = false;
}
$('revision').textContent = summary.revision;
$('revision').href = `https://github.com/tc39/test262/commit/${summary.revision}`;

// A line needs two days.
const hasHistory = history.days.length > 1;
for (const node of document.querySelectorAll('#history, [href="#history"]')) node.hidden = !hasHistory;

for (const node of document.querySelectorAll('#programs, [href="#programs"]')) node.hidden = !measured;
for (const node of document.querySelectorAll('#speed, [href="#speed"]')) node.hidden = !summary.times;

const sections = [ranking(state, data), ...(measured ? [programs(state, data)] : []), ...(summary.times ? [speed(state, data)] : []), ...(hasHistory ? [historyChart(state, data)] : []), editions(state, data), features(state, data)];
const drawAll = () => sections.forEach(draw => draw());

const drawChips = () => $('chips').replaceChildren(...available().map(e => el('button', {
  type: 'button', 'aria-pressed': String(!hidden.has(e.id)),
  onclick: event => {
    if (!hidden.delete(e.id)) { if (state.shown().length === 1 && e.ran) return; hidden.add(e.id); }
    event.currentTarget.setAttribute('aria-pressed', String(!hidden.has(e.id)));
    drawAll();
  },
}, swatch(e), e.name)));
$('flags').hidden = !engines.some(e => e.experimental);
segmented($('flags'), [[false, 'Default settings'], [true, 'Also with flags on']], withFlags, v => { withFlags = v; drawChips(); drawAll(); });
drawChips();
drawAll();

let redrawMap = () => {};
$('theme').onclick = () => {
  const dark = getComputedStyle(document.documentElement).colorScheme === 'dark'
    || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'light' : 'dark';
  try { localStorage.setItem('theme', document.documentElement.dataset.theme); } catch {}
};
new MutationObserver(() => redrawMap()).observe(document.documentElement, { attributeFilter: ['data-theme'] });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => redrawMap());

try {
  const tests = await loadTests(bytes => { $('loading').textContent = `Loading the test list, ${(bytes / 1e6).toFixed(1)} MB`; });
  const views = testViews(state, data, tests);
  redrawMap = views.drawMap;
  sections.push(views.browse);
  views.browse();
} catch (error) {
  $('loading').textContent = `The test list did not load (${error.message}). Reload the page to try again.`;
}
