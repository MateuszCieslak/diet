import { and, asc, eq, gt, inArray, isNull, like, ne, or, type SQL } from 'drizzle-orm';
import type { CategoryKey } from '$lib/config/categories';
import type { Unit } from '$lib/config/units';
import type {
	Ingredient,
	IngredientCreate,
	IngredientPage,
	IngredientUpdate
} from '$lib/schemas/ingredient';
import { db } from '$lib/server/db';
import { toNum } from '$lib/server/db/decimal';
import { ingredientShopSections, ingredients, shopSections } from '$lib/server/db/schema';
import { encodeCursor, type Cursor } from '$lib/server/pagination';

type Row = typeof ingredients.$inferSelect;

export function toIngredient(row: Row): Ingredient {
	return {
		id: row.id,
		name: row.name,
		// The schema validates these on write, so the stored strings are config keys.
		unit: row.unit as Unit,
		category: row.category as CategoryKey,
		kcal: toNum(row.kcal),
		protein: toNum(row.protein),
		fat: toNum(row.fat),
		carbs: toNum(row.carbs),
		hidden: row.hiddenAt !== null
	};
}

/** `LIKE %q%` with `\`, `%` and `_` escaped. The name collation makes it case-insensitive. */
function nameContains(q: string): SQL {
	return like(ingredients.name, `%${q.replace(/[\\%_]/g, '\\$&')}%`);
}

const visible = isNull(ingredients.hiddenAt);

function nutritionValues(data: IngredientUpdate) {
	return {
		name: data.name,
		category: data.category,
		kcal: String(data.kcal),
		protein: String(data.protein),
		fat: String(data.fat),
		carbs: String(data.carbs)
	};
}

export const ingredientsPageSize = 30;

/**
 * One page of visible ingredients sorted by name, optionally filtered by a name fragment. The
 * cursor is the last row of the previous page.
 */
export async function listIngredients(opts: {
	q?: string;
	cursor?: Cursor | null;
	limit?: number;
}): Promise<IngredientPage> {
	const limit = opts.limit ?? ingredientsPageSize;
	const q = opts.q?.trim();
	const conditions: (SQL | undefined)[] = [visible];
	if (q) conditions.push(nameContains(q));
	if (opts.cursor) {
		const { name, id } = opts.cursor;
		conditions.push(
			or(gt(ingredients.name, name), and(eq(ingredients.name, name), gt(ingredients.id, id)))
		);
	}
	const rows = await db
		.select()
		.from(ingredients)
		.where(and(...conditions))
		.orderBy(asc(ingredients.name), asc(ingredients.id))
		// One extra row tells whether there is a next page.
		.limit(limit + 1);
	const page = rows.slice(0, limit);
	const last = page.at(-1);
	return {
		items: page.map(toIngredient),
		nextCursor: rows.length > limit && last ? encodeCursor(last) : null
	};
}

/** Any ingredient by id, hidden ones included (they still join from meals and plans). */
export async function getIngredient(id: number): Promise<Ingredient | null> {
	const [row] = await db.select().from(ingredients).where(eq(ingredients.id, id)).limit(1);
	return row ? toIngredient(row) : null;
}

/** The ids from `ids` that exist (hidden ingredients included). */
export async function existingIngredientIds(ids: number[]): Promise<Set<number>> {
	if (ids.length === 0) return new Set();
	const rows = await db
		.select({ id: ingredients.id })
		.from(ingredients)
		.where(inArray(ingredients.id, ids));
	return new Set(rows.map((r) => r.id));
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Replaces the ingredient's sections; a section deleted in the meantime is skipped. */
async function setSections(tx: Tx, ingredientId: number, sectionIds: number[]): Promise<void> {
	await tx
		.delete(ingredientShopSections)
		.where(eq(ingredientShopSections.ingredientId, ingredientId));
	if (sectionIds.length === 0) return;
	const sections = await tx
		.select({ id: shopSections.id, shopId: shopSections.shopId })
		.from(shopSections)
		.where(inArray(shopSections.id, sectionIds));
	if (sections.length === 0) return;
	await tx
		.insert(ingredientShopSections)
		.values(sections.map((s) => ({ ingredientId, shopId: s.shopId, sectionId: s.id })));
}

/** Shop id → section id of the ingredient's sections, as the form's `sections` values. */
export async function getIngredientSections(ingredientId: number): Promise<Record<string, string>> {
	const rows = await db
		.select()
		.from(ingredientShopSections)
		.where(eq(ingredientShopSections.ingredientId, ingredientId));
	return Object.fromEntries(rows.map((r) => [String(r.shopId), String(r.sectionId)]));
}

/** `sectionIds` must hold at most one section per shop (see `readSectionChoices`). */
export async function createIngredient(
	data: IngredientCreate,
	sectionIds: number[] = []
): Promise<number> {
	return db.transaction(async (tx) => {
		const [result] = await tx
			.insert(ingredients)
			.values({ ...nutritionValues(data), unit: data.unit })
			.$returningId();
		await setSections(tx, result.id, sectionIds);
		return result.id;
	});
}

/** Updates everything except the unit, which is immutable after creation. */
export async function updateIngredient(
	id: number,
	data: IngredientUpdate,
	sectionIds: number[] = []
): Promise<void> {
	await db.transaction(async (tx) => {
		await tx.update(ingredients).set(nutritionValues(data)).where(eq(ingredients.id, id));
		await setSections(tx, id, sectionIds);
	});
}

/** Ingredients are never deleted; hiding removes them from the list, search and pickers. */
export async function hideIngredient(id: number): Promise<void> {
	await db
		.update(ingredients)
		.set({ hiddenAt: new Date() })
		.where(and(eq(ingredients.id, id), visible));
}

/** True if a visible ingredient has this name (case-insensitive via the collation). */
export async function visibleNameExists(name: string, exceptId?: number): Promise<boolean> {
	const conditions = [visible, eq(ingredients.name, name.trim())];
	if (exceptId !== undefined) conditions.push(ne(ingredients.id, exceptId));
	const [row] = await db
		.select({ id: ingredients.id })
		.from(ingredients)
		.where(and(...conditions))
		.limit(1);
	return row !== undefined;
}
