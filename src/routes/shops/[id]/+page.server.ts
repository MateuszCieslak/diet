import { error, fail, redirect } from '@sveltejs/kit';
import * as v from 'valibot';
import { pl } from '$lib/i18n/pl';
import { shopNameSchema } from '$lib/schemas/shop';
import {
	DuplicateNameError,
	addSection,
	deleteSection,
	deleteShop,
	getShop,
	renameSection,
	renameShop,
	reorderSections
} from '$lib/server/repositories/shops';
import type { Actions, PageServerLoad } from './$types';

const idInput = v.pipe(v.string(), v.toNumber(), v.integer(), v.minValue(1));
const sectionIdSchema = v.object({ sectionId: idInput });
const reorderSchema = v.object({
	ids: v.pipe(v.string(), v.parseJson(), v.array(v.pipe(v.number(), v.integer(), v.minValue(1))))
});

/** The shop from the URL, or a 404. */
async function loadShop(param: string) {
	const id = Number(param);
	const shop = Number.isInteger(id) && id > 0 ? await getShop(id) : null;
	if (!shop) error(404);
	return shop;
}

/**
 * Validates the posted `name` and runs `write` with it. Failures name the form they belong to
 * (`action`, and `sectionId` for a section rename), so only that form shows the error.
 */
async function withName(
	form: FormData,
	target: { action: string; sectionId?: number },
	write: (name: string) => Promise<void>
) {
	const name = String(form.get('name') ?? '');
	const parsed = v.safeParse(shopNameSchema, { name });
	if (!parsed.success) return fail(400, { ...target, name, error: parsed.issues[0].message });
	try {
		await write(parsed.output.name);
	} catch (e) {
		if (e instanceof DuplicateNameError) {
			return fail(400, { ...target, name, error: pl.shops.nameTaken });
		}
		throw e;
	}
}

const invalid = () => fail(400, { action: 'other', error: pl.shops.actionFailed });

export const load: PageServerLoad = async ({ params }) => ({ shop: await loadShop(params.id) });

export const actions: Actions = {
	rename: async ({ params, request }) => {
		const shop = await loadShop(params.id);
		return withName(await request.formData(), { action: 'rename' }, (name) =>
			renameShop(shop.id, name)
		);
	},
	delete: async ({ params }) => {
		const shop = await loadShop(params.id);
		await deleteShop(shop.id);
		redirect(303, '/shops');
	},
	addSection: async ({ params, request }) => {
		const shop = await loadShop(params.id);
		return withName(await request.formData(), { action: 'addSection' }, (name) =>
			addSection(shop.id, name)
		);
	},
	renameSection: async ({ params, request }) => {
		const shop = await loadShop(params.id);
		const form = await request.formData();
		const parsed = v.safeParse(sectionIdSchema, { sectionId: form.get('sectionId') });
		if (!parsed.success) return invalid();
		const { sectionId } = parsed.output;
		return withName(form, { action: 'renameSection', sectionId }, (name) =>
			renameSection(shop.id, sectionId, name)
		);
	},
	deleteSection: async ({ params, request }) => {
		const shop = await loadShop(params.id);
		const form = await request.formData();
		const parsed = v.safeParse(sectionIdSchema, { sectionId: form.get('sectionId') });
		if (!parsed.success) return invalid();
		await deleteSection(shop.id, parsed.output.sectionId);
	},
	reorder: async ({ params, request }) => {
		const shop = await loadShop(params.id);
		const parsed = v.safeParse(reorderSchema, Object.fromEntries(await request.formData()));
		if (!parsed.success || !(await reorderSections(shop.id, parsed.output.ids))) return invalid();
	}
};
