import { summaryValues, getResultType, type CraftingInput } from "./crafting";
import { safeCell, sheetCells } from "./sheetOutput";
import { canNegate, columnFields, type SheetLayout, legacyKeys, type Field } from "./sheetLayout";

export function captureOrder(input: CraftingInput, result = getResultType(input.craftingDC, input.craftingRoll, input.naturalRoll)) {
  const cells = sheetCells(input, result);
  const base = Object.fromEntries(legacyKeys.map((key, i) => [key, cells[i]])) as Record<typeof legacyKeys[number], string>;
  const { activityWithClient, daysStr, resultDisplay, minimum, details, loss, stone, feeText } = summaryValues(input, result);
  const fields: Record<Field, string> = {
    ...base, client: input.clientName?.trim() || input.clientDiscordId?.trim() || "",
    item: input.itemName, quantity: String(input.quantity), start: input.startDate, days: daysStr, minimum,
    characterLevel: String(input.characterLevel), proficiency: input.proficiency, rarity: input.itemRarity,
    category: input.itemCategory, setup: String(input.setupDays), extra: String(input.additionalDays),
    material: input.preciousMaterial?.name ?? "", upgrade: input.upgradeFrom ?? "",
    fullActivity: activityWithClient, result: resultDisplay, details, loss, stone,
  };
  return Object.freeze({ fields: Object.freeze(fields), result,
    feeText, clientId: input.clientDiscordId?.trim() ?? "" });
}
export type SubmittedOrder = ReturnType<typeof captureOrder>;

export function renderSheet(order: SubmittedOrder, layout: SheetLayout, headers = false) {
  const columns = layout.filter(c=>c.enabled);
  const row = columns.map(column => {
    const fields = columnFields(column);
    const value = fields.map(key => order.fields[key]).filter(Boolean).join(column.separator ?? ", ");
    if (column.negative && canNegate(column) && value) return safeCell(-Number(value));
    return safeCell(value || (column.id === 10 && !column.fields ? "None" : ""));
  }).join("\t");
  return headers ? columns.map(c=>safeCell(c.label)).join("\t")+"\n"+row : row;
}
