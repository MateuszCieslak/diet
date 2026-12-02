import { fail, redirect } from '@sveltejs/kit';
import * as v from 'valibot';
import { pl } from '$lib/i18n/pl';
import { shopNameSchema } from '$lib/schemas/shop';
import { DuplicateNameError, createShop, listShops } from '$lib/server/repositories/shops';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async () => ({ shops: await listShops() });

export const actions: Actions = {
	/** Creates the shop and opens it, so its sections can be added right away. */
	create: async ({ request }) => {
		const name = String((await request.formData()).get('name') ?? '');
		const parsed = v.safeParse(shopNameSchema, { name });
		if (!parsed.success) return fail(400, { name, error: parsed.issues[0].message });
		let id: number;
		try {
			id = await createShop(parsed.output.name);
		} catch (e) {
			if (e instanceof DuplicateNameError) return fail(400, { name, error: pl.shops.nameTaken });
			throw e;
		}
		redirect(303, `/shops/${id}`);
	}
};
