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

export type Part = { field: Field | "text" | ""; label: string; literal?:string; before?:string; after?:string; separator?:string };

export const partName=(p:Part)=>p.field==="text"?p.literal||"Text":p.field?fieldLabels[p.field]:"Choose field";
export const incomplete=(parts:Part[])=>parts.some(p=>!p.field || (p.field==="text"&&!p.literal?.trim()));
export function validateParts(parts:Part[], sheet=false):Part[] {
  const fail=()=>new Error("Check the fields and text in this layout.");
  if (!Array.isArray(parts) || !parts.length || parts.length>8) throw fail();
  const seen=new Set<Field>();
  return parts.map(p=>{
    if (!p || !validText(p.label,60) || (sheet && p.label)) throw fail();
    const clean:Part={field:p.field,label:p.label};
    if (p.field==="text") {
      if (!validText(p.literal,200) || !p.literal.trim() || p.label) throw fail();
      clean.literal=p.literal;
    } else {
      if (!isField(p.field) || seen.has(p.field) || p.literal!==undefined) throw fail();
      seen.add(p.field);
    }
    for(const key of ["before","after","separator"] as const) {
      const value=p[key];
      if(value!==undefined) {
        if(!validText(value,key==="separator"?30:60)) throw fail();
        clean[key]=value;
      }
    }
    return clean;
  });
}

export function composeParts(parts:Part[], fallback:string, fieldValue:(field:Field)=>string,
  text=(s:string)=>s, label=(s:string)=>s+": ", join=(s:string)=>s) {
  let result="";
  for(const p of parts) {
    const value=p.field==="text"?text(p.literal??""):p.field?fieldValue(p.field):"";
    if(!value) continue;
    if(result) result+=join(p.separator??fallback);
    result+=(p.label?label(p.label):"")+text(p.before??"")+value+text(p.after??"");
  }
  return result;
}

export type SheetColumn = { parts?:Part[]; id: number | string; label: string; enabled: boolean; negative?: boolean; fields?: Field[]; separator?: string };
export type SheetLayout = SheetColumn[];
const NUMERIC_COLUMN_IDS = new Set([5, 7, 9, 12, 13, 14]);
export const isNumericSheetColumn = (id: SheetColumn["id"]): boolean =>
  typeof id === "number" && NUMERIC_COLUMN_IDS.has(id);

export const moneyFields: readonly Field[] = ["cost","fee","total","minimum","baseCost","modifiedCost","orderCost",
  "reduction","formulaCost","runestoneCost","minimumCost","materialsLost","materialsRecoverable"];
export const numericFields = new Set<Field>([...moneyFields,"level","dc","roll","quantity","characterLevel","setup","extra",
  "totalDays","extraSpent","daysToMinimum","natural","dcAdjustment","baseDC","rarityAdjustment","packSize","ammoTotal"]);
export function columnFields(column: SheetColumn): Field[] {
  if(column.parts) return column.parts.map(p=>p.field).filter(isField);
  return column.fields ?? (typeof column.id === "number" ? [legacyKeys[column.id]] : []);
}
export function canNegate(column: SheetColumn) {
  if(column.parts && (column.parts.length!==1 || column.parts[0].before || column.parts[0].after)) return false;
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
  if (!Array.isArray(value) || !value.length || value.length > 35) {
    throw new Error("This sheet layout has the wrong columns.");
  }
  const columns = value.map((entry): SheetColumn => {
    if (!entry || typeof entry !== "object") throw new Error("This sheet layout has an invalid column.");
    const { id, label, enabled, negative, fields, separator } = entry as Partial<SheetColumn>;
    const base = typeof id === "number" && Number.isSafeInteger(id) && id >= 0 && id < DEFAULT_SHEET_COLUMNS.length;
    const blank = typeof id === "string" && /^blank-[1-9]\d*$/.test(id);
    const custom = typeof id === "string" && /^custom-[1-9]\d*$/.test(id);
    const parts=entry.parts===undefined?undefined:validateParts(entry.parts,true);
    if (parts && (blank || fields!==undefined || separator!==undefined)) throw new Error("Conflicting column formats.");
    if (custom && !parts && fields === undefined) throw new Error("A custom column needs fields.");
    if (fields !== undefined && ((!base && !custom) || !Array.isArray(fields) || !fields.length || fields.length > 8 ||
      !fields.every(isField) || new Set(fields).size !== fields.length)) throw new Error("Invalid sheet fields.");
    if (separator !== undefined && (!fields || !validText(separator, 30))) throw new Error("Invalid separator.");
    if ((!base && !blank && !custom) || typeof label !== "string" || (!blank && !parts && !label.trim()) ||
      (blank && label !== "") || label.length > 60 || /[\t\r\n\u2028\u2029]/.test(label) ||
      typeof enabled !== "boolean" ||
      (negative !== undefined && (typeof negative !== "boolean" || !(parts ? canNegate({id:id!,label,enabled,parts}) : fields ? fields.length === 1 && numericFields.has(fields[0]) : isNumericSheetColumn(id!))))) {
      throw new Error("This sheet layout has an invalid column.");
    }
    return { id: id!, label: label.trim(), enabled, ...(parts?{parts}:{}), ...(fields ? {fields, separator: separator ?? ", "} : {}), ...(negative === undefined ? {} : { negative }) };
  });
  const ids = new Set(columns.map(column => column.id));
  const baseIds = columns.filter(column => typeof column.id === "number").map(column => column.id as number);
  // New empty-start templates contain only composed and blank columns.
  if (!baseIds.length && ids.size===columns.length && columns.some(c=>c.enabled) && columns.every(c=>c.parts || c.label==="")) return columns;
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
  if (data?.version===3 && data.kind==="sheet") return validateSheetLayout(data.columns);
  if (Array.isArray(data?.columns) && data.columns.some((c:SheetColumn)=>c?.parts)) throw new Error("Unsupported layout version.");
  if (!(data?.version === 1 && data.kind === undefined && Array.isArray(data.columns) &&
    !data.columns.some((c: SheetColumn) => c?.fields !== undefined)) &&
    !(data?.version === 2 && data.kind === "sheet")) throw new Error("Choose a sheet layout exported by this app.");
  const columns=validateSheetLayout(data.columns);
  if(extendedSheet(columns)) throw new Error("Unsupported sheet version.");
  return columns;
}

export const extendedSheet=(cols:SheetLayout)=>cols.some(c=>c.parts) || !cols.some(c=>typeof c.id==="number");

export function serializeSheetLayout(columns: SheetLayout): string {
  if (extendedSheet(columns)) return JSON.stringify({version:3,kind:"sheet",columns:validateSheetLayout(columns)});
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
