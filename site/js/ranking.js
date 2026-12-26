import { $, date, el, engineCells, hideTip, number, percent, ofReference, REFERENCE, ranIn, segmented, share, showTip, size, sumOf } from './ui.js';

const areaNames = { language: 'Language', 'built-ins': 'Built-ins', intl402: 'Intl', annexB: 'Annex B', staging: 'Staging' };

/** Neither Intl, which is a standard of its own, nor the tests that test262 has not taken over yet. */
const CORE = ['language', 'built-ins', 'annexB'];

export const ranking = (state, { summary, history, programs }) => {
  let area = 'all', measure = 'pass';
  const small = programs?.programs.find(x => x.program === 'hello')?.engines ?? {};
  /** What a program of one line takes. An engine with flags on is the same program as without them. */
  const sizeOf = e => { const result = small[e.id.replace(/_exp$/, '')]; return result?.status === 'right' ? result : undefined; };
  const about = e => state.project(e.id);
  const compact = n => n.toLocaleString('en-US', { notation: 'compact', maximumSignificantDigits: 3 });
  const needsBeside = 'A program of one line and what it needs beside it to run, smallest first';

  /**
   * The measures that have nothing to do with the tests. `value` is undefined where it is not known, and `missing` says
   * why. The bar shows it relative to the largest one.
   */
  const others = {
    module: { title: 'Module size', note: needsBeside, value: e => sizeOf(e)?.module, text: size, second: e => (sizeOf(e).runtime ? `+ ${size(sizeOf(e).runtime)} runtime` : 'no runtime'), about: e => (sizeOf(e)?.compile ? undefined : 'runs the source itself'), missing: 'Not measured yet' },
    runtime: { title: 'Runtime size', note: needsBeside, value: e => sizeOf(e)?.runtime, text: value => (value ? size(value) : 'none'), second: e => `+ ${size(sizeOf(e).module)} module`, missing: 'Not measured yet' },
    stars: { title: 'GitHub stars', note: 'Stars of the whole project, also where the engine is only a part of it, such as Firefox or Bun', mostFirst: true, value: e => about(e).stars, text: compact, missing: 'Not on GitHub' },
    downloads: { title: 'npm downloads', note: 'Downloads in a week from npm, which only some of the engines use', mostFirst: true, value: e => about(e).downloads, text: compact, missing: 'Not installed from npm' },
    commit: { title: 'Last commit', note: 'Time since the last commit on the main branch, live from GitHub', value: e => about(e).commitAt && Date.now() - Date.parse(about(e).commitAt), text: () => '', live: true, missing: 'Not known' },
  };

  const lastResult = id => {
    const i = history.series[id]?.findLastIndex(v => v !== null) ?? -1;
    if (i < 0) return null;
    return { day: history.days[i], pass: history.series[id][i], total: history.totals[i] };
  };

  const drawOther = ({ note, mostFirst, value, text, second, about: aboutRow = () => undefined, live, missing }) => {
    const known = e => value(e) !== undefined;
    const rows = [...state.shown(), ...state.missing()].sort((a, b) => known(b) - known(a) || (known(a) ? (value(a) - value(b)) * (mostFirst ? -1 : 1) : 0));
    const most = Math.max(...rows.filter(known).map(value));
    $('ranking-note').textContent = note;
    $('board').replaceChildren(...rows.map((e, i) => {
      if (!known(e)) return el('li', {}, ...engineCells(e, '–'), el('span', { class: 'none', text: missing }));
      const bar = el('i', { colour: e.colour });
      bar.style.width = `${(100 * value(e)) / most}%`;
      return el('li', {}, ...engineCells(e, i + 1, aboutRow(e)), el('span', { class: 'bar' }, bar),
        el('span', { class: 'v' }, ...(live ? state.signal(e.id) : [text(value(e))]), ...(second ? [el('small', { text: second(e) })] : [])));
    }));
  };

  const drawTests = () => {
    const scope = sumOf(summary.parts.filter(part => state.inEdition(part.edition) && (area === 'all' || (area === 'core' ? CORE.includes(part.area) : part.area === area))));
    const rows = state.shown().sort((a, b) => share(scope, b) - share(scope, a));
    const sampled = e => ranIn(scope, e) < scope.total;
    const most = Math.max(...rows.filter(e => !sampled(e)).map(e => scope.total - scope.pass[e.index]));
    $('ranking-note').textContent = `${number(scope.total)} tests · ${date(summary.generatedAt)}`;
    $('board').replaceChildren(...rows.map((e, i) => {
      const pass = scope.pass[e.index], total = ranIn(scope, e), left = total - pass;
      const cells = engineCells(e, i + 1, e.run >= 0 ? `our run, ${sampled(e) ? `${number(total)} of the tests` : 'all tests'}` : undefined, state.signal(e.id));
      // the failures in a sample can't be compared with those in all tests
      if (!total || (sampled(e) && measure === 'fail')) return el('li', {}, ...cells, el('span', { class: 'none', text: total ? `${number(left)} of the ${number(total)} tests in our sample` : scope.total ? 'None of these tests are in our sample.' : 'There are no such tests.' }));
      const bar = el('i', { class: e.experimental && 'exp', colour: e.colour });
      bar.style.width = `${100 * (measure === 'pass' ? pass / total : left / most)}%`;
      const uncompiled = scope.uncompiled[e.index];
      return el('li', {
        onpointermove: event => showTip(event, el('strong', { text: e.name }), el('p', { text: `${number(pass)} pass, ${number(left)} fail${uncompiled ? `, ${number(uncompiled)} of them already when they are compiled` : ''}` }), ...(e.id === REFERENCE ? [] : [el('p', { text: `Passes ${ofReference(scope, e)} of the tests that V8 passes` })]),
          el('p', { text: `Version ${e.version}` }), el('p', { text: e.run >= 0 ? 'From our own run' : 'Official result of test262.fyi' })),
        onpointerleave: hideTip,
      }, ...cells,
      el('span', { class: 'bar' }, bar), el('span', { class: 'v', text: measure === 'pass' ? percent(pass, total) : number(left) },
        el('small', { text: e.id === REFERENCE ? 'reference' : `${ofReference(scope, e)} of V8` })));
    }), ...state.missing().map(e => {
      const last = lastResult(e.id);
      return el('li', {}, ...engineCells(e, '–'),
        el('span', { class: 'none', text: `${last ? 'No result in this run.' : 'Not measured yet'}${last ? ` ${percent(last.pass, last.total)} on ${date(last.day)}.` : ''}` }));
    }));
  };

  const draw = () => {
    const other = others[measure];
    $('area').hidden = !!other;
    if (other) drawOther(other); else drawTests();
    state.refreshSignals();
  };

  segmented($('area'), [['all', 'Everything'], ['core', 'Without Intl and staging'], ...Object.entries(areaNames).filter(([name]) => summary.areas.some(a => a.name === name))], area, v => { area = v; draw(); });
  segmented($('measure'), [['pass', 'Passing'], ['fail', 'Still failing'], ...Object.entries(others).map(([key, { title }]) => [key, title])], measure, v => { measure = v; draw(); });
  return draw;
};
