import { loadShoppingView, saveShoppingView } from './shopping-view-choice';

afterEach(() => {
	localStorage.clear();
	vi.restoreAllMocks();
});

test('a chosen shop is remembered; the category view forgets it', () => {
	expect(loadShoppingView()).toBeNull();
	saveShoppingView(3);
	expect(loadShoppingView()).toBe('3');
	saveShoppingView(null);
	expect(localStorage.getItem('diet:shoppingView')).toBeNull();
	expect(loadShoppingView()).toBeNull();
});

test('blocked storage means the category view', () => {
	vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
		throw new Error('blocked');
	});
	vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
		throw new Error('blocked');
	});
	expect(() => saveShoppingView(3)).not.toThrow();
	expect(loadShoppingView()).toBeNull();
});
