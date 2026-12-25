import { $, date, el, number, percent, segmented, swatch } from './ui.js';
import { describe } from './engines.js';
import { lettering, mark } from './dots.js';
import { ranking } from './ranking.js';
import { speed } from './speed.js';
import { historyChart } from './history.js';
import { loadTests, testViews } from './tests.js';
import { editions, features } from './coverage.js';

const get = async name => {
  const response = await fetch(`view/${name}.json`);
  if (!response.ok) throw new Error(`${name}.json: ${response.status}`);
  return response.json();
};

mark($('mark'));
lettering($('wordmark'), 'test262');

const [summary, history] = await Promise.all([get('summary'), get('history')]);
const data = { summary, history };

// Which engines the whole page shows. An engine that passed nothing did not run.
const engines = summary.engines.map(({ id, version }, index) => ({ ...describe(id), version, index, ran: summary.pass[index] > 0 }))
  .sort((a, b) => summary.pass[b.index] - summary.pass[a.index]);
const hidden = new Set();
let withFlags = false;
const available = () => engines.filter(e => withFlags || !e.experimental);
const state = {
  engines,
  shown: () => available().filter(e => e.ran && !hidden.has(e.id)),
  missing: () => available().filter(e => !e.ran && !hidden.has(e.id)),
};

const defaults = engines.filter(e => !e.experimental && e.ran);
const v8 = defaults.find(e => e.id === 'v8');
const score = e => percent(summary.pass[e.index], summary.total);
$('total').textContent = number(summary.total);
$('run').textContent = `${engines.length} engines · ${date(summary.generatedAt)}`;
$('finding').append(el('b', { text: `${defaults[0].name} passes the most: ${score(defaults[0])}` }), summary.ownRun?.partial ? ` of a sample of ${number(summary.total)} tests from test262, the official JavaScript test suite.` : ' of test262, the official JavaScript test suite.');
if (summary.ownRun) {
  const { runUrl, js2Commit, partial } = summary.ownRun;
  $('finding').append(` ${defaults.slice(1).map(e => `${e.name} passes ${score(e)}`).join(', ')}.`);
  $('own-run').replaceChildren(el('strong', { text: 'Our own run, not test262.fyi.' }), ` ${partial ? 'Only a sample of the tests, so the percentages differ from a full run. ' : ''}Made with the test262.fyi runner on ${summary.system ?? 'our own machine'}, ${date(summary.generatedAt)}. `,
    ...(js2Commit ? ['js2 at commit ', el('a', { href: `https://github.com/loopdive/js2/commit/${js2Commit}`, text: js2Commit.slice(0, 7) }), '. '] : []),
    ...(runUrl ? [el('a', { href: runUrl, text: 'See the run' })] : []));
  $('own-run').hidden = false;
  $('count-label').textContent = partial ? 'tests in this sample' : 'tests in this run';
  $('source').replaceChildren(`Results: our own run. Runner: `, el('a', { href: 'https://github.com/test262-fyi/data', text: 'test262-fyi/data' }), ', MIT licence, © 2025 test262.fyi. ');
} else if (v8 && v8 !== defaults[0]) $('finding').append(` V8, the engine in Chrome and Node.js, passes ${score(v8)}.`);
$('revision').textContent = summary.revision;
$('revision').href = `https://github.com/tc39/test262/commit/${summary.revision}`;

// A line needs two days.
const hasHistory = history.days.length > 1;
for (const node of document.querySelectorAll('#history, [href="#history"]')) node.hidden = !hasHistory;

for (const node of document.querySelectorAll('#speed, [href="#speed"]')) node.hidden = !summary.times;

const sections = [ranking(state, data), ...(summary.times ? [speed(state, data)] : []), ...(hasHistory ? [historyChart(state, data)] : []), editions(state, data), features(state, data)];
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
