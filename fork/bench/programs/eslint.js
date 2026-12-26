// Checks Acorn's source with six of ESLint's rules.
import { Linter } from 'eslint/universal';
import source from '../node_modules/acorn/dist/acorn.js' with { type: 'text' };

// ESLint uses these two of browsers and Node.js. An engine without them gets just enough for the options of the rules.
globalThis.URL ??= class URL {};
globalThis.structuredClone ??= value => (value === undefined ? value : JSON.parse(JSON.stringify(value)));

const rules = Object.fromEntries([ 'no-unused-vars', 'no-undef', 'eqeqeq', 'prefer-const', 'no-shadow', 'complexity' ].map(rule => [ rule, 'error' ]));

export const rounds = 3;
export default () => {
  const messages = new Linter().verify(source, [ { languageOptions: { ecmaVersion: 2022, sourceType: 'script' }, rules } ]);
  return messages.map(({ ruleId, line, column, message }) => `${line}:${column} ${ruleId} ${message}`).join('\n');
};
