// Renders a page of 500 products to HTML with React.
import { createElement as h, memo, useMemo, useState } from 'react';
// react-dom/server also loads the streaming renderer, which needs a browser's MessageChannel
import { renderToStaticMarkup } from '../node_modules/react-dom/cjs/react-dom-server-legacy.browser.production.js';

const Price = memo(({ value }) => h('span', { className: 'price', style: { color: value > 50 ? 'red' : 'green' } }, `$${value.toFixed(2)}`));
const Product = ({ id, name, price, tags }) => {
  const [ open ] = useState(id % 3 === 0);
  return h('li', { id: `p${id}`, 'data-open': open }, h('h2', null, name), h(Price, { value: price }), open && h('ul', null, tags.map(tag => h('li', { key: tag }, tag, ' & more'))));
};
const Page = ({ products }) => {
  const total = useMemo(() => products.reduce((sum, { price }) => sum + price, 0), [ products ]);
  return h('main', null, h('h1', null, 'Products <all>'), h('ol', null, products.map(product => h(Product, { key: product.id, ...product }))), h('footer', null, total.toFixed(2)));
};
const products = Array.from({ length: 500 }, (_, id) => ({ id, name: `Product "${id}"`, price: (id * 37 % 1000) / 10, tags: [ 'new', `size ${id % 9}`, `tag-${id}` ] }));

export const rounds = 150;
export default () => renderToStaticMarkup(h(Page, { products }));
