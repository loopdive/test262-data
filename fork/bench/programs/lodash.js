// Groups, sorts, merges and compares made-up orders with lodash.
import _ from 'lodash';

const orders = _.range(3000).map(i => ({ id: i, customer: `customer ${(i * 7919) % 211}`, city: [ 'Berlin', 'Lima', 'Oslo', 'Kyoto' ][i % 4], items: _.times(i % 5, k => ({ sku: `sku-${(i * k) % 37}`, price: ((i * 31 + k * 17) % 997) / 10, count: k + 1 })) }));

export const rounds = 30;
export default () => {
  const byCustomer = _.mapValues(_.groupBy(orders, 'customer'), list => _.sumBy(_.flatMap(list, 'items'), item => item.price * item.count));
  const best = _.take(_.orderBy(_.toPairs(byCustomer), [ 1, 0 ], [ 'desc', 'asc' ]), 10);
  const copy = _.cloneDeep(orders);
  _.set(copy, '[17].items[1].price', 1);
  const merged = _.merge({}, ..._.map(_.countBy(orders, 'city'), (count, city) => ({ cities: { [_.kebabCase(`${city} shop`)]: count } })));
  const skus = _.uniq(_.flatMap(copy, order => _.map(order.items, 'sku'))).sort();
  return JSON.stringify([ best.map(([ name, sum ]) => [ name, sum.toFixed(2) ]), merged, skus.length, _.isEqual(orders, copy) ]);
};
