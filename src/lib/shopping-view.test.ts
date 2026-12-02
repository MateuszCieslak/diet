import type { Shop } from './shops';
import { groupShoppingItems, resolveShoppingView, type ShoppingItemView } from './shopping-view';

const v = (
	id: number,
	name: string,
	category: ShoppingItemView['category'],
	manual = false,
	done = false,
	sectionIds: number[] = []
): ShoppingItemView => ({ id, name, unit: null, amount: null, category, manual, done, sectionIds });

test('groups by category order, manual last, sorted with Polish collation', () => {
	const out = groupShoppingItems([
		v(1, 'Śliwki', 'fruit'),
		v(2, 'Banany', 'fruit'),
		v(3, 'Marchew', 'vegetables'),
		v(4, 'Zapałki', null, true),
		v(5, 'Mleko', 'dairy', false, true)
	]);
	expect(out.open.map((g) => g.key)).toEqual(['vegetables', 'fruit', 'other']);
	expect(out.open[1].items.map((i) => i.name)).toEqual(['Banany', 'Śliwki']);
	expect(out.done.map((i) => i.id)).toEqual([5]);
});

test('manual items share the other group and done items are sorted by name', () => {
	const out = groupShoppingItems([
		v(1, 'Zapałki', null, true),
		v(2, 'Folia', 'other'),
		v(3, 'Żurek', 'drinks', false, true),
		v(4, 'Ćwikła', 'vegetables', false, true),
		v(5, 'Cebula', 'vegetables', false, true)
	]);
	expect(out.open).toEqual([
		{ key: 'other', label: 'Inne', items: [v(2, 'Folia', 'other'), v(1, 'Zapałki', null, true)] }
	]);
	expect(out.done.map((i) => i.name)).toEqual(['Cebula', 'Ćwikła', 'Żurek']);
});

test('category groups are labelled with the category names', () => {
	const out = groupShoppingItems([v(1, 'Marchew', 'vegetables'), v(2, 'Mleko', 'dairy')]);
	expect(out.open.map((g) => g.label)).toEqual(['Warzywa', 'Nabiał']);
});

const selgros: Shop = {
	id: 3,
	name: 'Selgros',
	sections: [
		{ id: 30, name: 'Mięso' },
		{ id: 10, name: 'Warzywa' },
		{ id: 20, name: 'Pusty dział' }
	]
};

test('a shop groups open items by its sections in order, the rest last as "Pozostałe"', () => {
	const out = groupShoppingItems(
		[
			v(1, 'Marchew', 'vegetables', false, false, [10, 99]),
			v(2, 'Kurczak', 'meat', false, false, [30]),
			v(3, 'Cebula', 'vegetables', false, false, [10]),
			v(4, 'Sól', 'spices'),
			v(5, 'Zapałki', null, true),
			v(6, 'Schab', 'meat', false, true, [30])
		],
		selgros
	);
	expect(out.open.map((g) => [g.key, g.label, g.items.map((i) => i.name)])).toEqual([
		['section-30', 'Mięso', ['Kurczak']],
		['section-10', 'Warzywa', ['Cebula', 'Marchew']],
		['other', 'Pozostałe', ['Sól', 'Zapałki']]
	]);
	expect(out.done.map((i) => i.id)).toEqual([6]);
});

test('resolveShoppingView finds the stored shop and falls back to categories', () => {
	expect(resolveShoppingView('3', [selgros])).toBe(selgros);
	expect(resolveShoppingView('7', [selgros])).toBeNull();
	expect(resolveShoppingView(null, [selgros])).toBeNull();
	expect(resolveShoppingView('categories', [selgros])).toBeNull();
});
