import { listShoppingItems } from '$lib/server/repositories/shopping';
import { listShops } from '$lib/server/repositories/shops';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => ({
	items: await listShoppingItems(),
	shops: await listShops()
});
