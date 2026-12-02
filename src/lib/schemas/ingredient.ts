import * as v from 'valibot';
import { categories, type CategoryKey } from '$lib/config/categories';
import { units, type Unit } from '$lib/config/units';
import { pl } from '$lib/i18n/pl';
import type { Shop } from '$lib/shops';
import { decimalInput, nameInput } from './common';

export type Ingredient = {
	id: number;
	name: string;
	unit: Unit;
	category: CategoryKey;
	kcal: number;
	protein: number;
	fat: number;
	carbs: number;
	hidden: boolean;
};

/** The largest value a `decimal(7,2)` nutrition column holds. */
export const nutritionMax = 99999.99;

const nutritionInput = v.pipe(
	decimalInput({ allowZero: true }),
	v.maxValue(nutritionMax, pl.errors.max('99 999,99'))
);

const ingredientFields = {
	name: nameInput,
	category: v.picklist(categories, pl.errors.required),
	kcal: nutritionInput,
	protein: nutritionInput,
	fat: nutritionInput,
	carbs: nutritionInput
};

export const ingredientCreateSchema = v.object({
	...ingredientFields,
	unit: v.picklist(units, pl.errors.required)
});

/** The unit is immutable after creation, so the update schema drops it (`v.object` strips unknown keys). */
export const ingredientUpdateSchema = v.object(ingredientFields);

/** A page of the ingredients list; `nextCursor` is `null` on the last page. */
export type IngredientPage = { items: Ingredient[]; nextCursor: string | null };

export type IngredientCreate = v.InferOutput<typeof ingredientCreateSchema>;
export type IngredientUpdate = v.InferOutput<typeof ingredientUpdateSchema>;

/** What the ingredient form posts and gets back after a failed submit: raw strings as typed. */
export type IngredientFormValues = {
	name: string;
	unit: string;
	category: string;
	kcal: string;
	protein: string;
	fat: string;
	carbs: string;
	/** Shop id → chosen section id, or `''` for none (posted as `section-<shopId>`). */
	sections: Record<string, string>;
};

const formNumber = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 2, useGrouping: false });

export function ingredientFormValues(
	ingredient: Ingredient,
	sections: Record<string, string> = {}
): IngredientFormValues {
	return {
		name: ingredient.name,
		unit: ingredient.unit,
		category: ingredient.category,
		kcal: formNumber.format(ingredient.kcal),
		protein: formNumber.format(ingredient.protein),
		fat: formNumber.format(ingredient.fat),
		carbs: formNumber.format(ingredient.carbs),
		sections
	};
}

/** Reads the form fields as strings (missing fields become `''`). */
export function readIngredientForm(form: FormData): IngredientFormValues {
	const get = (key: string) => {
		const value = form.get(key);
		return typeof value === 'string' ? value : '';
	};
	const sections: Record<string, string> = {};
	for (const [key, value] of form) {
		const shopId = /^section-(\d+)$/.exec(key)?.[1];
		if (shopId && typeof value === 'string') sections[shopId] = value;
	}
	return {
		name: get('name'),
		unit: get('unit'),
		category: get('category'),
		kcal: get('kcal'),
		protein: get('protein'),
		fat: get('fat'),
		carbs: get('carbs'),
		sections
	};
}

/**
 * The section ids chosen in the form, one at most per shop. A shop or section deleted while the
 * form was open counts as no choice; `null` when a field holds a non-number or a section of another
 * shop (only a tampered form does that).
 */
export function readSectionChoices(
	sections: Record<string, string>,
	shops: readonly Shop[]
): number[] | null {
	const ids: number[] = [];
	for (const [shopId, sectionId] of Object.entries(sections)) {
		if (sectionId === '') continue;
		if (!/^\d+$/.test(sectionId)) return null;
		const id = Number(sectionId);
		const owner = shops.find((s) => s.sections.some((section) => section.id === id));
		if (!owner) continue;
		if (String(owner.id) !== shopId) return null;
		ids.push(id);
	}
	return ids;
}
