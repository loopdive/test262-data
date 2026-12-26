// Formats Acorn's source with Prettier.
import { format } from 'prettier/standalone';
import * as babel from 'prettier/plugins/acorn';
import estree from 'prettier/plugins/estree';
import source from '../node_modules/acorn/dist/acorn.js' with { type: 'text' };

export const rounds = 2;
export default () => format(source, { parser: 'acorn', plugins: [ babel, estree ], singleQuote: true });
