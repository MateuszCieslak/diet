import * as v from 'valibot';
import { shopNameSchema } from './shop';

test('shopNameSchema trims and requires a name of at most 120 characters', () => {
	expect(v.parse(shopNameSchema, { name: '  Selgros ' })).toEqual({ name: 'Selgros' });
	expect(v.safeParse(shopNameSchema, { name: '   ' }).success).toBe(false);
	expect(v.safeParse(shopNameSchema, { name: 'x'.repeat(121) }).success).toBe(false);
});
