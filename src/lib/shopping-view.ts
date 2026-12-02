import { categories, type CategoryKey } from '$lib/config/categories';
import type { Unit } from '$lib/config/units';
import { pl } from '$lib/i18n/pl';
import type { Shop } from '$lib/shops';

/**
 * One row of the shopping list as the page shows it. For items built from the plan the name, unit
 * and category come from the ingredient; manual items have no category.
 */
export type ShoppingItemView = {
	id: number;
	name: string;
	unit: Unit | null;
	amount: number | null;
	category: CategoryKey | null;
	manual: boolean;
	done: boolean;
	/** The ingredient's sections, one at most per shop; empty for manual items. */
	sectionIds: number[];
};

/** `key` is a category, `section-<id>` or `'other'`; `label` is what the heading shows. */
export type ShoppingGroup = { key: string; label: string; items: ShoppingItemView[] };

const collator = new Intl.Collator('pl');
const byName = (a: ShoppingItemView, b: ShoppingItemView) => collator.compare(a.name, b.name);

/** The open items grouped by category, in `categories` order; manual items go under `'other'`. */
function byCategory(open: ShoppingItemView[]): ShoppingGroup[] {
	const groups = new Map<CategoryKey, ShoppingItemView[]>();
	for (const item of open) {
		const key = item.manual ? 'other' : (item.category ?? 'other');
		groups.set(key, [...(groups.get(key) ?? []), item]);
	}
	return categories
		.filter((key) => groups.has(key))
		.map((key) => ({ key, label: pl.categories[key], items: groups.get(key) ?? [] }));
}

/** The open items grouped by the shop's sections in its order; everything else last. */
function byShop(open: ShoppingItemView[], shop: Shop): ShoppingGroup[] {
	const groups = new Map<number, ShoppingItemView[]>();
	const rest: ShoppingItemView[] = [];
	for (const item of open) {
		const section = shop.sections.find((s) => item.sectionIds.includes(s.id));
		if (section) groups.set(section.id, [...(groups.get(section.id) ?? []), item]);
		else rest.push(item);
	}
	const sections: ShoppingGroup[] = shop.sections
		.filter((s) => groups.has(s.id))
		.map((s) => ({ key: `section-${s.id}`, label: s.name, items: groups.get(s.id) ?? [] }));
	return rest.length > 0
		? [...sections, { key: 'other', label: pl.shopping.otherGroup, items: rest }]
		: sections;
}

/**
 * Splits the list into open items grouped by category (in `categories` order, manual items under
 * `'other'`) or, with `shop`, by that shop's sections in its order (the rest last), and done
 * items. Empty groups are omitted; items are sorted by name with Polish collation.
 */
export function groupShoppingItems(
	items: ShoppingItemView[],
	shop?: Shop | null
): { open: ShoppingGroup[]; done: ShoppingItemView[] } {
	const open = items.filter((i) => !i.done).toSorted(byName);
	const done = items.filter((i) => i.done).toSorted(byName);
	return { open: shop ? byShop(open, shop) : byCategory(open), done };
}

/** The shop a stored view value (a shop id) points at; `null` means the category view. */
export function resolveShoppingView(stored: string | null, shops: readonly Shop[]): Shop | null {
	return shops.find((s) => String(s.id) === stored) ?? null;
}
