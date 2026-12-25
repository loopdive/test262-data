// Small building blocks shared by the sections. All text from the data goes in as text, never as markup.
export const $ = id => document.getElementById(id);

export const el = (tag, props = {}, ...children) => {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === false) continue;
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key === 'colour') node.style.setProperty('--c', value);
    else if (key === 'text') node.textContent = value;
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children);
  return node;
};

export const svg = (tag, attributes = {}, text) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  if (text !== undefined) node.textContent = text;
  return node;
};

export const swatch = engine => el('i', { class: engine.experimental ? 'sw exp' : 'sw', colour: engine.colour });

export const number = n => n.toLocaleString('en-US');
/** 100% and 0% are kept for engines that pass everything or nothing. */
export const percent = (pass, total, digits = 1) => {
  if (pass === total || !pass) return pass ? '100%' : '0%';
  const smallest = 10 ** -digits;
  return `${Math.min(100 - smallest, Math.max(smallest, (100 * pass) / total)).toFixed(digits)}%`;
};
export const date = value => new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** A row of buttons of which one is pressed. */
export const segmented = (node, options, initial, onchange) => {
  const buttons = options.map(([value, label]) => el('button', {
    type: 'button', text: label, 'aria-pressed': String(value === initial),
    onclick: () => { buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(options[i][0] === value))); onchange(value); },
  }));
  node.replaceChildren(...buttons);
};

const tip = $('tip');
export const showTip = (event, ...content) => {
  tip.replaceChildren(...content);
  tip.hidden = false;
  const { offsetWidth: w, offsetHeight: h } = tip;
  const x = event.clientX + 16 + w > innerWidth - 8 ? event.clientX - w - 16 : event.clientX + 16;
  tip.style.left = `${Math.max(8, x)}px`;
  tip.style.top = `${Math.max(8, Math.min(event.clientY + 16, innerHeight - h - 8))}px`;
};
export const hideTip = () => { tip.hidden = true; };
addEventListener('scroll', hideTip, { passive: true });
