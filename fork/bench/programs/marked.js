// Turns a long Markdown text into HTML with marked.
import { marked } from 'marked';

const text = Array.from({ length: 120 }, (_, i) => `
## Chapter ${i}

Some *emphasis*, **strong words**, \`code ${i}\` and a [link](https://example.com/${i} "Title ${i}").
A second line with <b>HTML</b> & an entity.

1. first
2. second
   - nested ${i}
   - [x] done

| Name | Value |
|------|------:|
| a    | ${i}  |
| b    | ~~2~~ |

> A quote
> over two lines

\`\`\`js
const x = ${i} < 3;
\`\`\`
`).join('\n');

export const rounds = 40;
export default () => marked.parse(text);
