import { $, date, el, number, REFERENCE, segmented, share } from './ui.js';
import { describe, projects } from './engines.js';
import { engineSwitches } from './filters.js';
import { liveProjects } from './projects.js';
import { ranking } from './ranking.js';
import { programs } from './programs.js';
import { drawUnscored } from './unscored.js';
import { about } from './about.js';
import { speed } from './speed.js';
import { historyChart } from './history.js';
import { loadTests, testViews } from './tests.js';
import { sources } from './sources.js';
import { editions, features } from './coverage.js';

const get = async name => {
  const response = await fetch(`view/${name}.json`);
  if (!response.ok) throw new Error(`${name}.json: ${response.status}`);
  return response.json();
};

const orNull = promise => promise.catch(() => null); // there may be no such file yet
const [summary, history, measured, known] = await Promise.all([get('summary'), get('history'), orNull(get('programs')), orNull(get('projects'))]);
const data = { summary, history, programs: measured };

// Which engines the whole page shows. An engine that passed nothing did not run.
const engines = summary.engines.map(({ id, version }, index) => ({ ...describe(id), version, index, ran: summary.pass[index] > 0, run: summary.runs.findIndex(run => run.ids.includes(id)) }))
  .sort((a, b) => share(summary, b) - share(summary, a));
/** Engines that have no results of test262 yet. */
const planned = Object.keys(projects).filter(id => !engines.some(e => e.id === id)).map(describe);
let withFlags = false, redrawMap = () => {};
const available = () => engines.filter(e => withFlags || !e.experimental);
const { hidden, draw: drawSwitches } = engineSwitches(() => [...available(), ...planned], () => drawAll());

/** The editions that count: 'all', the newest one of them such as 'ES2016', or 'ESNext' for only the proposals. */
let edition = 'all';
const editionNames = summary.editions.map(({ name }) => name);
const project = liveProjects(known ?? { engines: {} }, () => drawAll());
const state = {
  engines,
  shown: () => available().filter(e => e.ran && !hidden.has(e.id)),
  missing: () => [...available().filter(e => !e.ran), ...planned].filter(e => !hidden.has(e.id)),
  /** All engines that are switched on, without the ones with flags on. */
  listed: () => [...engines.filter(e => !e.experimental), ...planned].filter(e => !hidden.has(e.id)),
  /** For an engine that has other results than those of test262. */
  visible: id => !hidden.has(id.startsWith(REFERENCE) ? REFERENCE : id),
  inEdition: name => edition === 'all' || (edition === 'ESNext' || name === 'ESNext' ? name === edition : editionNames.indexOf(name) <= editionNames.indexOf(edition)),
  project: project.about, signal: project.signal, refreshSignals: project.refresh,
};
$('edition').replaceChildren(el('option', { value: 'all', text: 'All tests' }), ...editionNames.filter(name => name !== 'ESNext').reverse().map(name => el('option', { value: name, text: `Up to ${name}` })), el('option', { value: 'ESNext', text: 'Only proposals' }));
$('edition').onchange = event => { edition = event.target.value; drawAll(); redrawMap(); };

$('total').textContent = Object.keys(projects).length;
$('run').textContent = date(summary.generatedAt);
$('conformance-note').textContent = `${number(summary.total)} tests · ${date(summary.generatedAt)}`;
$('finding').append(el('b', { text: 'JavaScript engines, interpreters and ahead-of-time compilers, compared with V8' }), ', the engine in Chrome and Node.js.');
$('own-run').replaceChildren(...sources(summary, engines));
$('revision').textContent = summary.revision;
$('revision').href = `https://github.com/tc39/test262/commit/${summary.revision}`;

// A line needs two days.
const hasHistory = history.days.length > 1;
for (const node of document.querySelectorAll('#history, [href="#history"]')) node.hidden = !hasHistory;

for (const node of document.querySelectorAll('#programs, [href="#programs"]')) node.hidden = !measured;
for (const node of document.querySelectorAll('#speed, [href="#speed"]')) node.hidden = !summary.times;

const sections = [ranking(state, data), about(state), ...(measured ? [programs(state, data)] : []), ...(summary.times ? [speed(state, data)] : []), ...(hasHistory ? [historyChart(state, data)] : []), editions(state, data), features(state, data)];
const drawAll = () => sections.forEach(draw => draw());

$('flags').hidden = !engines.some(e => e.experimental);
segmented($('flags'), [[false, 'Default settings'], [true, 'Also with flags on']], withFlags, v => { withFlags = v; drawSwitches(); drawAll(); });
drawUnscored();
drawAll();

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
