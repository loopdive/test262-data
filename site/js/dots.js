// The dot-matrix lettering, on a grid of 5 by 7 dots per letter.
import { svg } from './ui.js';

const font = {
  t: ['01000', '01000', '11100', '01000', '01000', '01001', '00110'],
  e: ['00000', '00000', '01110', '10001', '11111', '10000', '01110'],
  s: ['00000', '00000', '01111', '10000', '01110', '00001', '11110'],
  2: ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  6: ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
};

const dot = (x, y, fill) => svg('circle', { cx: x + 0.5, cy: y + 0.5, r: 0.41, fill });

/** Every dot of the grid is drawn: letters bright, the ground behind them faint. */
export const lettering = (node, word) => {
  const width = word.length * 6 + 1;
  node.setAttribute('viewBox', `0 0 ${width} 9`);
  for (let y = 0; y < 9; y++) for (let x = 0; x < width; x++) {
    const on = font[word[Math.floor((x - 1) / 6)]]?.[y - 1]?.[(x - 1) % 6] === '1';
    node.append(dot(x, y, on ? 'var(--ink)' : 'var(--raise)'));
  }
};

/** The small mark: a field of tests with one still failing. */
export const mark = node => {
  node.setAttribute('viewBox', '0 0 5 5');
  for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) node.append(dot(x, y, x === 3 && y === 1 ? 'var(--fail)' : 'var(--ink)'));
};
