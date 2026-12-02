// Which shop groups the shopping list is a per-device choice (each person shops in their own
// places), so it lives in localStorage. Storage can be unavailable, so every access is guarded and
// the default is the category view.

const key = 'diet:shoppingView';

/** The stored shop id, or `null` for the category view; see `resolveShoppingView`. */
export function loadShoppingView(): string | null {
	try {
		return localStorage.getItem(key);
	} catch {
		return null;
	}
}

/** `null` (the category view, the default) removes the entry. */
export function saveShoppingView(shopId: number | null): void {
	try {
		if (shopId === null) localStorage.removeItem(key);
		else localStorage.setItem(key, String(shopId));
	} catch {
		// Not saved; the view still changes for this visit.
	}
}
