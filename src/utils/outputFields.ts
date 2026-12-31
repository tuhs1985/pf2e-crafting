import { calculateCraftingDC, minimumCostEstimate, normalizeMoney, summaryValues, getResultType, type CraftingInput } from "./crafting";
import { safeCell, sheetCells } from "./sheetOutput";
import { composeParts, canNegate, columnFields, type SheetLayout, legacyKeys, type Field } from "./sheetLayout";

export function captureOrder(input: CraftingInput, result = getResultType(input.craftingDC, input.craftingRoll, input.naturalRoll)) {
  const cells = sheetCells(input, result);
  const base = Object.fromEntries(legacyKeys.map((key, i) => [key, cells[i]])) as Record<typeof legacyKeys[number], string>;
  const { activity, activityWithClient, daysStr, resultDisplay, resultStr, charges, minimum, details, loss, stone, feeText } = summaryValues(input, result);
  const { costs, failed, lostCopper, recoverableCopper } = charges;
  const estimate = minimumCostEstimate(input, result, costs);
  const gp = (copper:number) => String(normalizeMoney(copper / 100));
  const extraSpent = failed ? 0 : input.additionalDays;
  const baseDC = calculateCraftingDC(input.itemLevel,"common",0);
  const rarityAdjustment = calculateCraftingDC(input.itemLevel,input.itemRarity,0) - baseDC;
  const packSize = input.ammunitionPackSize || 1;
  const ammo = packSize > 1 || input.itemCategory.trim().toLowerCase() === "ammo";
  const target = input.runeTransfer === "runestone" ? "runestone" : input.runeTransferTarget || "item";
  const clientName = input.clientName?.trim() ?? "";
  const clientId = input.clientDiscordId?.trim() ?? "";
  const fields: Record<Field, string> = {
    ...base, client: clientName || clientId, clientName, clientDiscordId: clientId,
    clientMention: /^\d{17,20}$/.test(clientId) ? `<@${clientId}>` : "",
    baseCost: String(costs.unitCost), modifiedCost: String(costs.costPer),
    orderCost: gp(costs.baseCostCopper), reduction: gp(costs.totalReduction),
    formulaCost: !input.hasFormula && input.formulaOption==="buy" ? gp(costs.formulaCost) : "",
    runestoneCost: input.runeTransfer==="runestone" ? gp(costs.runestoneCostCopper) : "",
    materialsLost: failed ? gp(lostCopper) : "", materialsRecoverable: failed ? gp(recoverableCopper) : "",
    totalDays: String(input.setupDays + extraSpent), extraSpent: String(extraSpent),
    daysToMinimum: estimate ? String(estimate.days) : "", minimumCost: estimate ? String(estimate.cost) : "",
    grade: input.preciousMaterial?.grade ?? "", bulk: input.itemBulk,
    natural: input.useAssurance ? "" : input.naturalRoll ?? "", unlinkedResult: resultStr,
    dcAdjustment: String(input.dcAdjustment || 0), baseDC: Number.isFinite(baseDC) ? String(baseDC) : "",
    rarityAdjustment: Number.isFinite(rarityAdjustment) ? String(rarityAdjustment) : "",
    activityOnly: activity, destination: input.runeTransfer ? target[0].toUpperCase()+target.slice(1) : "",
    packSize: ammo ? String(packSize) : "", ammoTotal: ammo ? String(packSize*input.quantity) : "",
    formulaOwned: input.hasFormula ? "Yes" : "No",
    formulaOption: input.hasFormula ? "" : input.formulaOption==="buy" ? "Purchase" : input.formulaOption==="work" ? "Work extra day" : "",
    item: input.itemName, quantity: String(input.quantity), start: input.startDate, days: daysStr, minimum,
    characterLevel: String(input.characterLevel), proficiency: input.proficiency, rarity: input.itemRarity,
    category: input.itemCategory, setup: String(input.setupDays), extra: String(input.additionalDays),
    material: input.preciousMaterial?.name ?? "", upgrade: input.upgradeFrom ?? "",
    fullActivity: activityWithClient, result: resultDisplay, details, loss, stone,
  };
  return Object.freeze({ fields: Object.freeze(fields), result, feeText });
}
export type SubmittedOrder = ReturnType<typeof captureOrder>;

export function renderSheet(order: SubmittedOrder, layout: SheetLayout, headers = false) {
  const columns = layout.filter(c=>c.enabled);
  const row = columns.map(column => {
    const fields = columnFields(column);
    const value = column.parts ? composeParts(column.parts,", ",key=>order.fields[key]) : fields.map(key => order.fields[key]).filter(Boolean).join(column.separator ?? ", ");
    if (canNegate(column) && value && (column.negative || fields[0]==="dcAdjustment")) {
      return safeCell(column.negative ? -Number(value) : Number(value));
    }
    return safeCell(value || (column.id === 10 && !column.parts && !column.fields ? "None" : ""));
  }).join("\t");
  return headers ? columns.map(c=>safeCell(c.label)).join("\t")+"\n"+row : row;
}
