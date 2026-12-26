// Checks 400 records, some of them wrong, against a schema with zod.
import { z } from 'zod';

const schema = z.array(z.object({
  id: z.number().int().positive(),
  name: z.string().min(2).max(40),
  email: z.email(),
  role: z.enum([ 'admin', 'editor', 'reader' ]).default('reader'),
  address: z.object({ city: z.string(), zip: z.string().regex(/^\d{5}$/) }).optional(),
  contact: z.discriminatedUnion('type', [ z.object({ type: z.literal('phone'), number: z.string() }), z.object({ type: z.literal('none') }) ]),
  tags: z.array(z.string().trim().toLowerCase()).max(3),
}));
const records = Array.from({ length: 400 }, (_, i) => ({
  id: i, name: 'n'.repeat(i % 45), email: i % 11 ? `user${i}@example.com` : 'nobody', role: [ 'admin', 'editor', undefined, 'owner' ][i % 4],
  address: i % 2 ? { city: 'Oslo', zip: String(10000 + i).slice(i % 5 ? 0 : 1) } : undefined,
  contact: i % 3 ? { type: 'phone', number: String(i) } : { type: 'none' }, tags: [ ' A', 'B ', 'c', 'd' ].slice(i % 4),
}));
const right = records.filter(record => schema.safeParse([ record ]).success);

export const rounds = 200;
export default () => {
  const { error } = schema.safeParse(records);
  return JSON.stringify([ error.issues.length, error.issues.slice(0, 20), schema.parse(right) ]);
};
