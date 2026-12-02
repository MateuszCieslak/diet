/** A section (aisle) of a shop. */
export type ShopSection = { id: number; name: string };

/** A shop with its sections in walking order. */
export type Shop = { id: number; name: string; sections: ShopSection[] };
