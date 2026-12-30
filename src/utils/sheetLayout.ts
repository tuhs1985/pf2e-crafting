export const DEFAULT_SHEET_COLUMNS = [
  "Activity", "Date", "Character", "Description", "Status", "Level",
  "DC Mod (rarity, etc.)", "DC", "Assured?", "Roll Result", "Client", "Discord roll link",
  "Cost (after reduction)", "Crafting fee", "Total charged",
] as const;

// These first 15 keys correspond to the permanent numeric sheet IDs.
export const legacyKeys = ["activity", "date", "character", "description", "status", "level", "dcMod", "dc",
  "assured", "roll", "client", "link", "cost", "fee", "total"] as const;
export const fieldLabels = {
  activity: "Activity type", date: "End date", character: "Character", description: "Description", status: "Status",
  level: "Item Level", dcMod: "DC Mod", dc: "DC", assured: "Assured?", roll: "Roll", client: "Client",
  clientName: "Client name", clientDiscordId: "Client Discord ID", clientMention: "Client Discord mention",
  baseCost:"Base cost", modifiedCost:"Modified cost", orderCost:"Order cost", reduction:"Cost reduction",
  formulaCost:"Formula cost", runestoneCost:"Runestone cost", minimumCost:"Minimum cost",
  materialsLost:"Materials lost", materialsRecoverable:"Materials recoverable",
  totalDays:"Total days", extraSpent:"Additional days spent", daysToMinimum:"Days to minimum",
  grade:"Material grade", bulk:"Bulk", natural:"Natural roll", unlinkedResult:"Result without link",
  dcAdjustment:"DC adjustment", baseDC:"Base DC", rarityAdjustment:"Rarity adjustment",
  activityOnly:"Activity without client", destination:"Transfer destination",
  packSize:"Pack size", ammoTotal:"Total ammunition", formulaOwned:"Formula owned", formulaOption:"Formula option",
  link: "Discord roll link", cost: "Cost", fee: "Crafting fee", total: "Total charged",
  item: "Item name", quantity: "Quantity", start: "Start date", days: "Days", minimum: "Material amount",
  characterLevel: "Character level", proficiency: "Proficiency", rarity: "Rarity", category: "Category",
  setup: "Setup days", extra: "Additional days", material: "Material", upgrade: "Upgrade from",
  fullActivity: "Activity with client", result: "Result with roll", details: "Cost with details",
  loss: "Materials on failure", stone: "Runestone on failure",
};
export type Field = keyof typeof fieldLabels;
export const isField = (v: unknown): v is Field => typeof v === "string" && Object.hasOwn(fieldLabels, v);

export type SheetColumn = { id: number | string; label: string; enabled: boolean; negative?: boolean; fields?: Field[]; separator?: string };
export type SheetLayout = SheetColumn[];
const NUMERIC_COLUMN_IDS = new Set([5, 7, 9, 12, 13, 14]);
export const isNumericSheetColumn = (id: SheetColumn["id"]): boolean =>
  typeof id === "number" && NUMERIC_COLUMN_IDS.has(id);

export const moneyFields: readonly Field[] = ["cost","fee","total","minimum","baseCost","modifiedCost","orderCost",
  "reduction","formulaCost","runestoneCost","minimumCost","materialsLost","materialsRecoverable"];
export const numericFields = new Set<Field>([...moneyFields,"level","dc","roll","quantity","characterLevel","setup","extra",
  "totalDays","extraSpent","daysToMinimum","natural","dcAdjustment","baseDC","rarityAdjustment","packSize","ammoTotal"]);
export function columnFields(column: SheetColumn): Field[] {
  return column.fields ?? (typeof column.id === "number" ? [legacyKeys[column.id]] : []);
}
export function canNegate(column: SheetColumn) {
  const fields = columnFields(column);
  return fields.length === 1 && numericFields.has(fields[0]);
}
export function validText(text: unknown, max: number): text is string {
  return typeof text === "string" && text.length <= max && !/[\t\r\n\u2028\u2029]/.test(text);
}

export function defaultSheetLayout(): SheetLayout {
  return DEFAULT_SHEET_COLUMNS.map((label, id) => ({ id, label, enabled: id < 11 }));
}

export function validateSheetLayout(value: unknown): SheetLayout {
  if (!Array.isArray(value) || value.length < 11 || value.length > 35) {
    throw new Error("This sheet layout has the wrong columns.");
  }
  const columns = value.map((entry): SheetColumn => {
    if (!entry || typeof entry !== "object") throw new Error("This sheet layout has an invalid column.");
    const { id, label, enabled, negative, fields, separator } = entry as Partial<SheetColumn>;
    const base = typeof id === "number" && Number.isSafeInteger(id) && id >= 0 && id < DEFAULT_SHEET_COLUMNS.length;
    const blank = typeof id === "string" && /^blank-[1-9]\d*$/.test(id);
    const custom = typeof id === "string" && /^custom-[1-9]\d*$/.test(id);
    if (custom && fields === undefined) throw new Error("A custom column needs fields.");
    if (fields !== undefined && ((!base && !custom) || !Array.isArray(fields) || !fields.length || fields.length > 8 ||
      !fields.every(isField) || new Set(fields).size !== fields.length)) throw new Error("Invalid sheet fields.");
    if (separator !== undefined && (!fields || !validText(separator, 30))) throw new Error("Invalid separator.");
    if ((!base && !blank && !custom) || typeof label !== "string" || (!blank && !label.trim()) ||
      (blank && label !== "") || label.length > 60 || /[\t\r\n\u2028\u2029]/.test(label) ||
      typeof enabled !== "boolean" ||
      (negative !== undefined && (typeof negative !== "boolean" || !(fields ? fields.length === 1 && numericFields.has(fields[0]) : isNumericSheetColumn(id!))))) {
      throw new Error("This sheet layout has an invalid column.");
    }
    return { id: id!, label: label.trim(), enabled, ...(fields ? {fields, separator: separator ?? ", "} : {}), ...(negative === undefined ? {} : { negative }) };
  });
  const ids = new Set(columns.map(column => column.id));
  const baseIds = columns.filter(column => typeof column.id === "number").map(column => column.id as number);
  if (ids.size !== columns.length || ![11, 12, DEFAULT_SHEET_COLUMNS.length].includes(baseIds.length) ||
    baseIds.some(id => id >= baseIds.length) ||
    (baseIds.length < DEFAULT_SHEET_COLUMNS.length && columns.length !== baseIds.length) ||
    !columns.some(column => column.enabled)) throw new Error("The sheet layout must contain each column and show at least one.");
  // Extend older layouts without changing their visible columns or order.
  for (let id = baseIds.length; id < DEFAULT_SHEET_COLUMNS.length; id++) {
    columns.push({ id, label: DEFAULT_SHEET_COLUMNS[id], enabled: false });
  }
  return columns;
}

export function parseSheetLayout(text: string): SheetLayout {
  if (text.length > 100000) throw new Error("Layout too large.");
  const data = JSON.parse(text);
  if (!(data?.version === 1 && data.kind === undefined && Array.isArray(data.columns) &&
    !data.columns.some((c: SheetColumn) => c?.fields !== undefined)) &&
    !(data?.version === 2 && data.kind === "sheet")) throw new Error("Choose a sheet layout exported by this app.");
  return validateSheetLayout(data.columns);
}

export function serializeSheetLayout(columns: SheetLayout): string {
  const format = columns.some(c => c.fields) ? {version: 2, kind: "sheet"} : {version: 1};
  return JSON.stringify({ ...format, columns: validateSheetLayout(columns) }, null, 2);
}

export function formatLayoutRow(row: string, columns: SheetLayout): string {
  const cells = row.split("\t");
  return columns.filter(column => column.enabled).map(column => {
    const value = typeof column.id === "number" ? cells[column.id] ?? "" : "";
    if (!column.negative || !isNumericSheetColumn(column.id) || value === "") return value;
    const number = Number(value);
    return Number.isFinite(number) ? String(-number) : value;
  }).join("\t");
}

export function formatLayoutWithHeaders(row: string, columns: SheetLayout): string {
  const headers = columns.filter(column => column.enabled).map(column =>
    /^[=+\-@]/.test(column.label.trim()) ? `'${column.label}` : column.label).join("\t");
  return `${headers}\n${formatLayoutRow(row, columns)}`;
}
