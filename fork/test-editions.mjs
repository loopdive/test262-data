// The edition of the language that each test needs, for the filter of the page. test262.fyi only counts tests by feature,
// so that a test with two features counts twice there and one without a feature not at all.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** What test262.fyi's generator takes for a feature that is still a proposal, or a standard of its own. */
const PROPOSAL = 99;
/** The last edition before test262 asked for a feature's name in every new test. */
const BEFORE_FEATURES = 6;

const source = readFileSync(join(import.meta.dirname, '../controller/generate.js'), 'utf8');
const table = /const featureByEdition = new Map\((Object\.entries\(\{[\s\S]*?\}\)\.concat\(.*\))\);/.exec(source)?.[1];
if (!table) throw new Error('controller/generate.js has no table of features and editions any more');
const editionOf = new Map(Function(`return ${table}`)());

/** The names in `features`, which is a list in brackets or one with a line for each. */
const featuresIn = header => {
  const [ , inline, lines ] = /^features:[ \t]*(?:\[([^\]]*)\]|((?:\r?\n[ \t]*-.*)+))/m.exec(header) ?? [];
  return (inline?.split(',') ?? lines?.split('\n').map(line => line.replace(/^\s*-/, '')) ?? []).map(name => name.split('#')[0].trim()).filter(Boolean);
};

/** The number of the edition, such as 5 or 16 for ES2025, or 99 for a proposal. */
export default text => {
  const header = /\/\*---([\s\S]*?)---\*\//.exec(text)?.[1] ?? '';
  const features = featuresIn(header);
  if (features.length) return Math.max(...features.map(name => editionOf.get(name) ?? PROPOSAL));
  return /^\s*es5id:/m.test(header) ? 5 : BEFORE_FEATURES;
};
