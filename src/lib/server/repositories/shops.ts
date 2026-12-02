import { and, asc, eq, max } from 'drizzle-orm';
import { isValidReorder } from '$lib/plan';
import type { Shop } from '$lib/shops';
import { db } from '$lib/server/db';
import { isDuplicateKeyError } from '$lib/server/db/errors';
import { shopSections, shops } from '$lib/server/db/schema';

/** A shop name, or a section name within its shop, is already taken. */
export class DuplicateNameError extends Error {}

/** Runs a write, turning a unique-name violation into `DuplicateNameError`. */
async function uniqueName<T>(write: () => Promise<T>): Promise<T> {
	try {
		return await write();
	} catch (e) {
		if (isDuplicateKeyError(e)) throw new DuplicateNameError();
		throw e;
	}
}

const withSections = {
	sections: { orderBy: [asc(shopSections.position), asc(shopSections.id)] }
};

function toShop(row: { id: number; name: string; sections: { id: number; name: string }[] }): Shop {
	return {
		id: row.id,
		name: row.name,
		sections: row.sections.map(({ id, name }) => ({ id, name }))
	};
}

/** All shops by name, each with its sections in walking order. */
export async function listShops(): Promise<Shop[]> {
	const rows = await db.query.shops.findMany({ orderBy: [asc(shops.name)], with: withSections });
	return rows.map(toShop);
}

export async function getShop(id: number): Promise<Shop | null> {
	const row = await db.query.shops.findFirst({ where: eq(shops.id, id), with: withSections });
	return row ? toShop(row) : null;
}

export async function createShop(name: string): Promise<number> {
	return uniqueName(async () => {
		const [result] = await db.insert(shops).values({ name }).$returningId();
		return result.id;
	});
}

export async function renameShop(id: number, name: string): Promise<void> {
	await uniqueName(() => db.update(shops).set({ name }).where(eq(shops.id, id)));
}

/** Also removes its sections and every ingredient's section in it (cascade). */
export async function deleteShop(id: number): Promise<void> {
	await db.delete(shops).where(eq(shops.id, id));
}

/** Adds a section at the end of the shop's order. */
export async function addSection(shopId: number, name: string): Promise<void> {
	await uniqueName(() =>
		db.transaction(async (tx) => {
			// Locks the shop, so two adds do not take the same position.
			await tx.select({ id: shops.id }).from(shops).where(eq(shops.id, shopId)).for('update');
			const [last] = await tx
				.select({ position: max(shopSections.position) })
				.from(shopSections)
				.where(eq(shopSections.shopId, shopId));
			await tx.insert(shopSections).values({ shopId, name, position: (last?.position ?? -1) + 1 });
		})
	);
}

export async function renameSection(shopId: number, sectionId: number, name: string) {
	await uniqueName(() =>
		db
			.update(shopSections)
			.set({ name })
			.where(and(eq(shopSections.id, sectionId), eq(shopSections.shopId, shopId)))
	);
}

/** Ingredients in this section lose their section in the shop (cascade). */
export async function deleteSection(shopId: number, sectionId: number): Promise<void> {
	await db
		.delete(shopSections)
		.where(and(eq(shopSections.id, sectionId), eq(shopSections.shopId, shopId)));
}

/** Sets positions to the given order. `false` if the ids are not exactly the shop's sections. */
export async function reorderSections(shopId: number, orderedIds: number[]): Promise<boolean> {
	return db.transaction(async (tx) => {
		const rows = await tx
			.select({ id: shopSections.id })
			.from(shopSections)
			.where(eq(shopSections.shopId, shopId))
			.for('update');
		if (
			!isValidReorder(
				rows.map((r) => r.id),
				orderedIds
			)
		) {
			return false;
		}
		for (const [position, id] of orderedIds.entries()) {
			await tx.update(shopSections).set({ position }).where(eq(shopSections.id, id));
		}
		return true;
	});
}
