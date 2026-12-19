import itemsDbRaw from "../data/items.db.json";

// Compressed database format
type CompressedDb = {
  v?: number;
  m?: [string, number, string | null, string | null, number, string | null, number?, number?][];
  u?: number[][];
  r: string[];      // rarities lookup
  c: string[];      // categories lookup
  b: string[];      // bulks lookup
  p: number[];      // costs/prices lookup
  n: string[];      // item names
  i: number[][];    // item data: [rarityIdx, categoryIdx, bulkIdx, costIdx, consumable, level]
};

// Decompressed item type
export type ItemDbEntry = {
  name: string;
  level: number;
  rarity: string;
  category: string;
  bulk: string;
  cost: number;
  consumable: boolean;
  itemType: string;
  carriedBulk: number | null;
  materialType: string | null;
  materialGrade: string | null;
  pricePer: number;
  baseItem: string | null;
  canCustomizeMaterial: boolean;
  isRune: boolean;
  runeTarget: string | null;
  upgradeFrom: number[];
};

// Decompress the database once on module load
const db = itemsDbRaw as CompressedDb;
const items: ItemDbEntry[] = db.i.map((item, idx) => ({
  name: db.n[idx],
  level: item[5],
  rarity: db.r[item[0]],
  category: db.c[item[1]],
  bulk: db.b[item[2]],
  cost: db.p[item[3]],
  consumable: item[4] === 1,
  itemType: db.m?.[idx]?.[0] ?? "",
  carriedBulk: db.m?.[idx]?.[1] ?? null,
  materialType: db.m?.[idx]?.[2] ?? null,
  materialGrade: db.m?.[idx]?.[3] ?? null,
  pricePer: db.m?.[idx]?.[4] ?? 1,
  baseItem: db.m?.[idx]?.[5] ?? null,
  canCustomizeMaterial: db.m?.[idx]?.[6] === 1,
  isRune: !!db.m?.[idx]?.[7],
  runeTarget: [null, "weapon", "armor", "shield", "item"][db.m?.[idx]?.[7] ?? 0] ?? null,
  upgradeFrom: db.u?.[idx] ?? [],
}));

// Add the possible rarities for autocomplete
const RARITIES = ["common", "uncommon", "rare", "unique"];

// Exact lookups run during form renders. Keep the first match in catalogue order.
const byName = new Map<string, ItemDbEntry>();
for (const item of items) {
  const key = item.name.toLowerCase();
  if (!byName.has(key)) byName.set(key, item);
}

export function findItem(name: string) {
  return byName.get(name.toLowerCase());
}

export function upgradeSources(item: ItemDbEntry) {
  return item.upgradeFrom.map(index => items[index]);
}

export const runestoneCost = findItem("Runestone")?.cost ?? 3;

export function getItemSuggestions(query: string): ItemDbEntry[] {
  if (!query) return [];
  const lower = query.toLowerCase();
  const limit = 50;
  const exact: ItemDbEntry[] = [];
  const prefixes: ItemDbEntry[] = [];
  const other: ItemDbEntry[] = [];
  for (const item of items) {
    const name = item.name.toLowerCase();
    if (name === lower) exact.push(item);
    else if (name.startsWith(lower)) {
      if (prefixes.length < limit) prefixes.push(item);
    } else if (other.length < limit && name.includes(lower)) other.push(item);
  }
  return [...exact, ...prefixes, ...other].slice(0, limit);
}

// Add a helper for rarity suggestions
export function getRaritySuggestions(query: string): string[] {
  if (!query) return RARITIES;
  const lower = query.toLowerCase();
  return RARITIES.filter(r => r.startsWith(lower));
}
