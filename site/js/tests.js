// The dot map of all tests and the folder browser. A test's mask has a bit set for every engine that fails it,
// and one of the bits after the last engine for each of our own runs that does not hold the test.
import { $, el, hideTip, number, showTip } from './ui.js';
import { lowestFirst, matrix } from './matrix.js';

const PAGE = 200;
/** The letters of fork/build-data.mjs. */
const EDITIONS = { a: 'ES5', z: 'ESNext', ...Object.fromEntries([...'bcdefghijklmnopqrstuvwxy'].map((letter, i) => [letter, `ES${2015 + i}`])) };

/** Reads tests.json and reports how much has arrived. */
export const loadTests = async report => {
  const response = await fetch('view/tests.json');
  if (!response.ok) throw new Error(`tests.json: ${response.status}`);
  const chunks = [];
  let received = 0;
  for (const reader = response.body.getReader(); ;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    report(received += value.length);
  }
  return JSON.parse(await new Blob(chunks).text()).flatMap(([folder, tests, letters]) => Object.entries(tests).map(([name, mask], i) => ({ folder, name, mask, edition: EDITIONS[letters[i]] })));
};

export const testViews = (state, { summary }, tests) => {
  const engineCount = summary.engines.length;
  const areas = summary.areas.map(({ name }) => ({ name, tests: tests.filter(t => t.folder === name || t.folder.startsWith(`${name}/`)) }));
  const byId = id => state.engines.find(e => e.id === id);
  const ran = id => state.engines.find(e => e.id === id && e.ran);
  const v8 = ran('v8');
  let a = state.engines.find(e => e.ran && e !== v8 && !e.experimental) ?? state.engines[0], b = a !== v8 ? v8 : null;
  let folder = '', filter = null, query = '', sortBy = null, limit = PAGE;

  // ---- Map ----
  const ranBy = (test, engine) => !engine || engine.run < 0 || !((test.mask >> (engineCount + engine.run)) & 1);
  const compared = test => state.inEdition(test.edition) && ranBy(test, a) && ranBy(test, b);
  const fails = (test, engine) => (test.mask >> engine.index) & 1;
  /** Which of the legend's groups a test is in. */
  const groupOf = test => (b ? fails(test, a) * 2 + fails(test, b) : fails(test, a));
  const groups = () => (b
    ? [[2, `${b.name} passes, ${a.name} fails`, '--orange'], [1, `${a.name} passes, ${b.name} fails`, '--blue'], [3, 'Both fail', '--fail'], [0, 'Both pass', '--dot']]
    : [[1, `${a.name} fails`, '--fail'], [0, `${a.name} passes`, '--dot']]);

  const drawMap = () => {
    const all = groups();
    const shown = tests.filter(compared);
    const totals = all.map(([g]) => shown.reduce((n, t) => n + (groupOf(t) === g), 0));
    $('map-legend').replaceChildren(...all.map(([g, label, colour], i) => {
      const content = [el('i', { colour: `var(${colour})` }), label, el('b', { text: number(totals[i]) })];
      if (g === 0) return el('span', {}, ...content);
      return el('button', { type: 'button', title: 'List these tests below', onclick: () => { filter = { label, test: groupPredicate(g) }; openFolder(''); $('crumbs').scrollIntoView({ block: 'center' }); } }, ...content);
    }));
    const probe = $('map-legend');
    const resolved = Object.fromEntries(all.map(([g, , name]) => { probe.style.color = `var(${name})`; return [g, getComputedStyle(probe).color]; }));
    probe.style.color = '';
    for (const { tests: whole, canvas, note } of areas) {
      const list = whole.filter(compared);
      const width = canvas.clientWidth;
      const pitch = width < 600 ? 2 : 3;
      const columns = Math.floor(width / pitch);
      const rows = Math.ceil(list.length / columns);
      const density = Math.max(1, Math.round(devicePixelRatio));
      canvas.width = columns * pitch * density;
      canvas.height = rows * pitch * density;
      canvas.style.width = `${columns * pitch}px`;
      const context = canvas.getContext('2d');
      const size = pitch * density - Math.max(1, density * (pitch - 2));
      for (const [g] of all) {
        context.fillStyle = resolved[g];
        list.forEach((test, i) => { if (groupOf(test) === g) context.fillRect((i % columns) * pitch * density, Math.floor(i / columns) * pitch * density, size, size); });
      }
      note.textContent = `${number(list.length)} ${list.length < whole.length ? `of ${number(whole.length)} tests, that ${b ? 'both' : 'it'} ran` : 'tests'}, ${a.name} fails ${number(list.reduce((n, t) => n + fails(t, a), 0))}`;
      const at = event => {
        const box = canvas.getBoundingClientRect();
        return list[Math.floor(((event.clientY - box.top) / box.height) * rows) * columns + Math.floor(((event.clientX - box.left) / box.width) * columns)];
      };
      canvas.onpointermove = event => {
        const test = at(event);
        if (!test) return hideTip();
        const failing = state.shown().filter(e => fails(test, e)).map(e => e.name);
        const unknown = state.shown().filter(e => !ranBy(test, e)).map(e => e.name);
        showTip(event, el('strong', { text: test.name }), el('p', { text: `${test.folder}, ${test.edition}` }), el('p', { text: failing.length ? `Fails in ${failing.join(', ')}` : 'Passes in every engine shown' }), ...(unknown.length ? [el('p', { text: `Not run by ${unknown.join(', ')}` })] : []));
      };
      canvas.onpointerleave = hideTip;
      canvas.onclick = event => { const test = at(event); if (test) { filter = null; openFolder(test.folder); $('crumbs').scrollIntoView({ block: 'center' }); } };
    }
  };
  // Keeps the engines chosen now, so that the list stays the same when the map changes.
  const groupPredicate = group => {
    const [one, other] = [a, b];
    return test => {
      if (!ranBy(test, one) || !ranBy(test, other)) return false;
      return (other ? fails(test, one) * 2 + fails(test, other) : fails(test, one)) === group;
    };
  };

  $('map').replaceChildren(...areas.map(area => {
    area.canvas = el('canvas', { 'aria-hidden': 'true' });
    area.note = el('span');
    return el('div', { class: 'area' }, el('p', {}, el('b', { text: area.name }), area.note), area.canvas);
  }));
  const pickers = () => {
    const options = (chosen, none) => [...(none ? [el('option', { value: '', text: 'nothing' })] : []),
      ...state.engines.filter(e => e.ran).map(e => el('option', { value: e.id, text: e.name, selected: e === chosen }))];
    $('map-a').replaceChildren(...options(a));
    $('map-b').replaceChildren(...options(b, true));
  };
  pickers();
  $('map-a').onchange = event => { a = byId(event.target.value); drawMap(); };
  $('map-b').onchange = event => { b = byId(event.target.value) ?? null; drawMap(); };

  // ---- Folder browser ----
  const openFolder = path => { folder = path; limit = PAGE; browse(); };

  const browse = () => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const matching = tests.filter(t => {
      if (!state.inEdition(t.edition) || (filter && !filter.test(t))) return false;
      if (!words.length) return true;
      const path = `${t.folder}/${t.name}`.toLowerCase();
      return words.every(w => path.includes(w));
    });
    const prefix = folder && `${folder}/`;
    const rows = new Map();
    let inside = 0;
    for (const test of matching) {
      const own = test.folder === folder;
      if (!own && !test.folder.startsWith(prefix)) continue;
      inside++;
      const name = own ? test.name : test.folder.slice(prefix.length).split('/')[0];
      const key = own ? `${name}.js` : name;
      let row = rows.get(key);
      if (!row) rows.set(key, row = { name: key, folder: !own, total: 0, pass: new Array(engineCount).fill(0), ran: new Array(engineCount).fill(0) });
      row.total++;
      for (const engine of state.engines) {
        if (!ranBy(test, engine)) continue;
        row.ran[engine.index]++;
        if (!fails(test, engine)) row.pass[engine.index]++;
      }
    }
    const list = [...rows.values()].sort((x, y) => y.folder - x.folder);
    for (const row of list) row.head = row.folder
      ? el('button', { type: 'button', title: row.name, text: `${row.name}/`, onclick: () => openFolder(prefix + row.name) })
      : el('a', { href: `https://github.com/tc39/test262/blob/${summary.revision}/test/${prefix}${row.name}`, title: `${row.name}, source on GitHub`, text: row.name });
    if (sortBy) list.sort(lowestFirst(byId(sortBy)));
    matrix($('browse'), list.length ? 'Folder or test' : 'No tests match', state.shown(), list.slice(0, limit), { by: sortBy, set: id => { sortBy = id; browse(); } });
    $('more').hidden = list.length <= limit;
    $('more').textContent = `Show ${number(Math.min(PAGE, list.length - limit))} more of ${number(list.length)}`;
    $('browse-note').textContent = `${number(inside)} ${filter || words.length ? 'matching ' : ''}tests${folder ? ' in this folder' : ''}. Click an engine to put its lowest results first.`;
    const parts = folder ? folder.split('/') : [];
    $('crumbs').replaceChildren(el('button', { type: 'button', text: 'test', onclick: () => openFolder('') }),
      ...parts.flatMap((part, i) => [el('span', { text: '/' }), el('button', { type: 'button', text: part, onclick: () => openFolder(parts.slice(0, i + 1).join('/')) })]));
    $('filter').replaceChildren(...(filter ? [el('button', { type: 'button', title: 'Show all tests again', text: `${filter.label}  ✕`, onclick: () => { filter = null; openFolder(''); } })] : []));
  };

  let typing;
  $('search').oninput = event => { clearTimeout(typing); typing = setTimeout(() => { query = event.target.value; openFolder(''); }, 180); };
  $('more').onclick = () => { limit += PAGE; browse(); };

  let drawnWidth = 0;
  new ResizeObserver(([entry]) => { if (entry.contentRect.width !== drawnWidth) { drawnWidth = entry.contentRect.width; drawMap(); } }).observe($('map'));
  return { browse, drawMap };
};
