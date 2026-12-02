import { relations, sql } from 'drizzle-orm';
import {
	date,
	datetime,
	decimal,
	index,
	int,
	mysqlTable,
	primaryKey,
	text,
	uniqueIndex,
	varchar
} from 'drizzle-orm/mysql-core';

// Config keys (units, categories, meal types, user keys) are stored as varchar, never ENUM.
// DECIMAL columns come back as strings; convert them with `toNum` in repositories.

const createdAt = () =>
	datetime('created_at')
		.notNull()
		.default(sql`CURRENT_TIMESTAMP`);

const updatedAt = () =>
	datetime('updated_at')
		.notNull()
		.default(sql`CURRENT_TIMESTAMP`)
		.$onUpdate(() => new Date());

export const ingredients = mysqlTable('ingredients', {
	id: int('id').autoincrement().primaryKey(),
	name: varchar('name', { length: 120 }).notNull(),
	unit: varchar('unit', { length: 8 }).notNull(),
	category: varchar('category', { length: 32 }).notNull(),
	kcal: decimal('kcal', { precision: 7, scale: 2 }).notNull(),
	protein: decimal('protein', { precision: 7, scale: 2 }).notNull(),
	fat: decimal('fat', { precision: 7, scale: 2 }).notNull(),
	carbs: decimal('carbs', { precision: 7, scale: 2 }).notNull(),
	hiddenAt: datetime('hidden_at'),
	createdAt: createdAt(),
	updatedAt: updatedAt()
});

export const meals = mysqlTable(
	'meals',
	{
		id: int('id').autoincrement().primaryKey(),
		name: varchar('name', { length: 120 }).notNull(),
		photoPath: varchar('photo_path', { length: 64 }),
		preparation: text('preparation'),
		createdAt: createdAt(),
		updatedAt: updatedAt()
	},
	(t) => [uniqueIndex('meals_name_unique').on(t.name)]
);

/** SQL table `meal_types`; named so it does not clash with the `mealTypes` config constant. */
export const mealTypeLinks = mysqlTable(
	'meal_types',
	{
		mealId: int('meal_id')
			.notNull()
			.references(() => meals.id, { onDelete: 'cascade' }),
		type: varchar('type', { length: 32 }).notNull()
	},
	(t) => [primaryKey({ columns: [t.mealId, t.type] })]
);

export const mealIngredients = mysqlTable('meal_ingredients', {
	id: int('id').autoincrement().primaryKey(),
	mealId: int('meal_id')
		.notNull()
		.references(() => meals.id, { onDelete: 'cascade' }),
	ingredientId: int('ingredient_id')
		.notNull()
		.references(() => ingredients.id, { onDelete: 'restrict' }),
	amount: decimal('amount', { precision: 8, scale: 2 }).notNull(),
	position: int('position').notNull()
});

export const planMeals = mysqlTable(
	'plan_meals',
	{
		id: int('id').autoincrement().primaryKey(),
		date: date('date', { mode: 'string' }).notNull(),
		position: int('position').notNull(),
		sourceMealId: int('source_meal_id').references(() => meals.id, { onDelete: 'set null' }),
		name: varchar('name', { length: 120 }).notNull(),
		photoPath: varchar('photo_path', { length: 64 }),
		preparation: text('preparation'),
		/** How many portions of the meal are eaten; multiplies nutrition, cooking and shopping. */
		portions: decimal('portions', { precision: 5, scale: 2 }).notNull().default('1'),
		createdAt: createdAt()
	},
	(t) => [index('plan_meals_date_position_idx').on(t.date, t.position)]
);

export const planMealIngredients = mysqlTable('plan_meal_ingredients', {
	id: int('id').autoincrement().primaryKey(),
	planMealId: int('plan_meal_id')
		.notNull()
		.references(() => planMeals.id, { onDelete: 'cascade' }),
	ingredientId: int('ingredient_id')
		.notNull()
		.references(() => ingredients.id, { onDelete: 'restrict' }),
	amount: decimal('amount', { precision: 8, scale: 2 }).notNull(),
	position: int('position').notNull()
});

export const planMealExclusions = mysqlTable(
	'plan_meal_exclusions',
	{
		planMealId: int('plan_meal_id')
			.notNull()
			.references(() => planMeals.id, { onDelete: 'cascade' }),
		userKey: varchar('user_key', { length: 32 }).notNull()
	},
	(t) => [primaryKey({ columns: [t.planMealId, t.userKey] })]
);

/** People who already ate a planned meal; always a subset of the people who eat it. */
export const planMealEaten = mysqlTable(
	'plan_meal_eaten',
	{
		planMealId: int('plan_meal_id')
			.notNull()
			.references(() => planMeals.id, { onDelete: 'cascade' }),
		userKey: varchar('user_key', { length: 32 }).notNull()
	},
	(t) => [primaryKey({ columns: [t.planMealId, t.userKey] })]
);

/** One shared list, so there is no list table. `ingredientId` null means a manual item. */
export const shoppingListItems = mysqlTable('shopping_list_items', {
	id: int('id').autoincrement().primaryKey(),
	ingredientId: int('ingredient_id').references(() => ingredients.id, { onDelete: 'restrict' }),
	name: varchar('name', { length: 120 }),
	unit: varchar('unit', { length: 8 }),
	amount: decimal('amount', { precision: 10, scale: 2 }),
	doneAt: datetime('done_at'),
	createdAt: createdAt()
});

export const shops = mysqlTable(
	'shops',
	{
		id: int('id').autoincrement().primaryKey(),
		name: varchar('name', { length: 120 }).notNull(),
		createdAt: createdAt()
	},
	(t) => [uniqueIndex('shops_name_unique').on(t.name)]
);

/** Sections (aisles) of a shop, in walking order by `position`. */
export const shopSections = mysqlTable(
	'shop_sections',
	{
		id: int('id').autoincrement().primaryKey(),
		shopId: int('shop_id')
			.notNull()
			.references(() => shops.id, { onDelete: 'cascade' }),
		name: varchar('name', { length: 120 }).notNull(),
		position: int('position').notNull()
	},
	(t) => [uniqueIndex('shop_sections_shop_name_unique').on(t.shopId, t.name)]
);

/** At most one section per shop for an ingredient; the repository checks the section's shop. */
export const ingredientShopSections = mysqlTable(
	'ingredient_shop_sections',
	{
		ingredientId: int('ingredient_id')
			.notNull()
			.references(() => ingredients.id, { onDelete: 'cascade' }),
		shopId: int('shop_id')
			.notNull()
			.references(() => shops.id, { onDelete: 'cascade' }),
		sectionId: int('section_id')
			.notNull()
			.references(() => shopSections.id, { onDelete: 'cascade' })
	},
	(t) => [primaryKey({ columns: [t.ingredientId, t.shopId] })]
);

export const mealsRelations = relations(meals, ({ many }) => ({
	types: many(mealTypeLinks),
	ingredients: many(mealIngredients)
}));

export const mealTypeLinksRelations = relations(mealTypeLinks, ({ one }) => ({
	meal: one(meals, { fields: [mealTypeLinks.mealId], references: [meals.id] })
}));

export const mealIngredientsRelations = relations(mealIngredients, ({ one }) => ({
	meal: one(meals, { fields: [mealIngredients.mealId], references: [meals.id] }),
	ingredient: one(ingredients, {
		fields: [mealIngredients.ingredientId],
		references: [ingredients.id]
	})
}));

export const planMealsRelations = relations(planMeals, ({ one, many }) => ({
	sourceMeal: one(meals, { fields: [planMeals.sourceMealId], references: [meals.id] }),
	ingredients: many(planMealIngredients),
	exclusions: many(planMealExclusions),
	eaten: many(planMealEaten)
}));

export const planMealIngredientsRelations = relations(planMealIngredients, ({ one }) => ({
	planMeal: one(planMeals, {
		fields: [planMealIngredients.planMealId],
		references: [planMeals.id]
	}),
	ingredient: one(ingredients, {
		fields: [planMealIngredients.ingredientId],
		references: [ingredients.id]
	})
}));

export const planMealExclusionsRelations = relations(planMealExclusions, ({ one }) => ({
	planMeal: one(planMeals, {
		fields: [planMealExclusions.planMealId],
		references: [planMeals.id]
	})
}));

export const planMealEatenRelations = relations(planMealEaten, ({ one }) => ({
	planMeal: one(planMeals, {
		fields: [planMealEaten.planMealId],
		references: [planMeals.id]
	})
}));

export const shoppingListItemsRelations = relations(shoppingListItems, ({ one }) => ({
	ingredient: one(ingredients, {
		fields: [shoppingListItems.ingredientId],
		references: [ingredients.id]
	})
}));

export const shopsRelations = relations(shops, ({ many }) => ({
	sections: many(shopSections)
}));

export const shopSectionsRelations = relations(shopSections, ({ one }) => ({
	shop: one(shops, { fields: [shopSections.shopId], references: [shops.id] })
}));
