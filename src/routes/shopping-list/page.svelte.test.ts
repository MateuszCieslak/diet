import { render } from 'vitest-browser-svelte';
import type { Ingredient } from '$lib/schemas/ingredient';
import Page from './+page.svelte';

const egg: Ingredient = {
	id: 5,
	name: 'Jajko',
	unit: 'pcs',
	category: 'dairy',
	kcal: 78,
	protein: 6.3,
	fat: 5.3,
	carbs: 0.6,
	hidden: false
};

afterEach(() => {
	vi.restoreAllMocks();
});

// iOS Safari moves focus off the input when an option is tapped, before the click arrives (the
// pointerdown preventDefault does not stop it there), so the pick must not wait for the click.
test('a tapped suggestion is picked before the name input loses focus', async () => {
	vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
		Response.json({ items: [egg], nextCursor: null })
	);
	const screen = render(Page, { data: { items: [], shops: [] } } as never);
	const name = screen.getByRole('combobox', { name: 'Nazwa' });
	await name.fill('ja');
	const option = screen.getByRole('option', { name: /Jajko/ });
	await expect.element(option).toBeVisible();

	const target = option.element();
	const tap = { bubbles: true, pointerType: 'touch', isPrimary: true };
	target.dispatchEvent(new PointerEvent('pointerdown', tap));
	target.dispatchEvent(new PointerEvent('pointerup', tap));
	(name.element() as HTMLInputElement).blur();

	await expect.element(name).toHaveValue('Jajko');
	await expect.element(screen.getByText('szt.')).toBeVisible();
});

test('a touch that turns into a scroll does not pick a suggestion', async () => {
	vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
		Response.json({ items: [egg], nextCursor: null })
	);
	const screen = render(Page, { data: { items: [], shops: [] } } as never);
	const name = screen.getByRole('combobox', { name: 'Nazwa' });
	await name.fill('ja');
	const option = screen.getByRole('option', { name: /Jajko/ });
	await expect.element(option).toBeVisible();

	const target = option.element();
	const tap = { bubbles: true, pointerType: 'touch', isPrimary: true };
	target.dispatchEvent(new PointerEvent('pointerdown', tap));
	target.dispatchEvent(new PointerEvent('pointercancel', tap));
	target.dispatchEvent(new PointerEvent('pointerup', tap));

	await expect.element(name).toHaveValue('ja');
});
