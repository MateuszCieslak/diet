# Shops and shop sections — design

**Why:** each person shops in different stores laid out differently. With an ingredient's section
known per shop, the shopping list can be walked aisle by aisle in the shop you are standing in.

## Decided with the author

- A **shops page**, not in the bottom navigation. Create, rename and delete shops (name only).
- Per shop: add, rename and delete **sections** (name only). Sections are ordered by **drag and
  drop**; the order is stored in the database and never shown as numbers.
- In the ingredient create/edit form: **one section per shop** (or none) for each shop.
- On the shopping list: a switch between **"Kategorie"** (today's view) and each shop. A shop groups
  open items by its sections in the stored order.
- Shops and sections are shared; the chosen view is remembered **per device**.

## Builder's calls (approved with the playback)

- Entry point: a shop icon button in the shopping list header → `/shops` (list) → `/shops/[id]`
  (sections). Deleting a shop (cascades its sections and assignments) or a section (unassigns its
  ingredients) asks for confirmation. Names are unique (shops globally, sections within a shop).
- Ingredient form: a "Działy w sklepach" fieldset with one select per shop, default "— brak —".
- Shopping list, shop view: ingredients without a section in that shop and manual items go into a
  last "Pozostałe" group; done items stay at the bottom as today. The chips row is shown only when
  at least one shop exists; a remembered shop that was deleted falls back to "Kategorie".

## Approach

- Tables `shops (id, name unique)`, `shop_sections (id, shop_id → cascade, name, position,
  unique(shop_id, name))`, `ingredient_shop_sections (ingredient_id → cascade, shop_id → cascade,
  section_id → cascade, PK(ingredient_id, shop_id))`. The server checks that each section belongs to
  its shop. One Drizzle migration.
- Drag and drop reuses `svelte-dnd-action` (`dragHandleZone` + `dragHandle`) exactly as the plan
  day does, posting the new id order to a `reorder` action. Rejected: a hand-written pointer drag
  (a second mechanism to keep working on iOS) and a new library (SortableJS).
- `ShoppingItemView` gains `sectionIds: number[]`; `groupShoppingItems(items, shop?)` returns
  labelled groups for either view, so the polling endpoint stays as is.
