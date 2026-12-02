import * as v from 'valibot';
import {
	ingredientCreateSchema,
	ingredientFormValues,
	ingredientUpdateSchema,
	readIngredientForm,
	readSectionChoices
} from './ingredient';
import type { Shop } from '$lib/shops';

test('update schema ignores unit', () => {
	const out = v.parse(ingredientUpdateSchema, {
		name: 'Jajko',
		unit: 'g',
		category: 'dairy',
		kcal: '70',
		protein: '6',
		fat: '5',
		carbs: '0,5'
	});
	expect(out).not.toHaveProperty('unit');
	expect(out.carbs).toBe(0.5);
});

test('create schema rejects unknown unit and category', () => {
	const base = { name: 'X', kcal: 1, protein: 0, fat: 0, carbs: 0 };
	expect(
		v.safeParse(ingredientCreateSchema, { ...base, unit: 'kg', category: 'dairy' }).success
	).toBe(false);
	expect(
		v.safeParse(ingredientCreateSchema, { ...base, unit: 'g', category: 'nope' }).success
	).toBe(false);
});

test('create schema accepts zero nutrition and rejects values that do not fit the column', () => {
	const base = { name: 'Woda', unit: 'ml', category: 'drinks', protein: '0', fat: '0', carbs: '0' };
	expect(v.parse(ingredientCreateSchema, { ...base, kcal: '0' }).kcal).toBe(0);
	expect(v.safeParse(ingredientCreateSchema, { ...base, kcal: '100000' }).success).toBe(false);
});

test('form values use a Polish comma so they parse back unchanged', () => {
	const values = ingredientFormValues({
		id: 1,
		name: 'Jajko',
		unit: 'pcs',
		category: 'dairy',
		kcal: 70,
		protein: 6.25,
		fat: 5,
		carbs: 0.5,
		hidden: false
	});
	expect(values.carbs).toBe('0,5');
	expect(values.protein).toBe('6,25');
	expect(v.parse(ingredientCreateSchema, values).carbs).toBe(0.5);
});

test('readIngredientForm returns empty strings for missing fields', () => {
	const form = new FormData();
	form.set('name', 'Jajko');
	expect(readIngredientForm(form)).toEqual({
		name: 'Jajko',
		unit: '',
		category: '',
		kcal: '',
		protein: '',
		fat: '',
		carbs: '',
		sections: {}
	});
});

test('readIngredientForm reads one section field per shop', () => {
	const form = new FormData();
	form.set('section-3', '12');
	form.set('section-4', '');
	form.set('sectionx', '9');
	expect(readIngredientForm(form).sections).toEqual({ '3': '12', '4': '' });
});

const shops: Shop[] = [
	{ id: 3, name: 'Selgros', sections: [{ id: 12, name: 'Nabiał' }] },
	{ id: 4, name: 'Lidl', sections: [{ id: 20, name: 'Lodówki' }] }
];

test('readSectionChoices returns the chosen section ids and skips shops without one', () => {
	expect(readSectionChoices({ '3': '12', '4': '' }, shops)).toEqual([12]);
	expect(readSectionChoices({}, shops)).toEqual([]);
});

test('readSectionChoices rejects a section of another shop or a non-number', () => {
	expect(readSectionChoices({ '4': '12' }, shops)).toBeNull();
	expect(readSectionChoices({ '3': 'abc' }, shops)).toBeNull();
});

test('readSectionChoices skips a shop or section deleted while the form was open', () => {
	expect(readSectionChoices({ '9': '55', '4': '20' }, shops)).toEqual([20]);
	expect(readSectionChoices({ '3': '77' }, shops)).toEqual([]);
});
