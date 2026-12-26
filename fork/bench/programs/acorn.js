// Parses Acorn's own source with Acorn.
import { parse } from 'acorn';
import source from '../node_modules/acorn/dist/acorn.js' with { type: 'text' };

const count = node => {
  let nodes = 0;
  for (const value of Object.values(node)) {
    for (const child of Array.isArray(value) ? value : [ value ]) if (child && typeof child.type === 'string') nodes += count(child);
  }
  return nodes + 1;
};

export const rounds = 20;
export default () => count(parse(source, { ecmaVersion: 'latest', sourceType: 'script' }));
