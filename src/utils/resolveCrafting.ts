import {
  calculateCraftingDC, calculateOrderCosts, calculateSetupDays, getCostModifierError,
  getProficiencyBonus, getResultType, minimumCostEstimate, normalizeDiscordRollLink, type CraftingInput,
} from "./crafting";
import { materialLabel, gradeLabels } from "./materials";
import { runestoneCost } from "./itemCatalog";
import type { OrderForm } from "./orderForm";
import type { ResolvedItem } from "./resolveItem";

// Resolve the current form without replacing editable values with calculated ones.
export function resolveCrafting(form: OrderForm, item: ResolvedItem) {
  const {
    character, characterLevel, proficiency, clientName, clientDiscordId, discordRollLink,
    itemName, itemCategory, itemBulk, runeTransfer, quantity, hasFormula, formulaOption,
    startDate, useAssurance, naturalRoll, craftingDC, dcAdjustment, craftingRoll, additionalDays,
    costModifier, addCraftingFee, feeOverride, selectedMaterial, selectedGrade,
  } = form;
  const {
    matchedItem, ammunitionPackSize, effectiveLevel, effectiveRarity, effectiveCost, magicResult,
    materialResult, materialError, upgradeEnabled, selectedPrior, upgradeCost,
  } = item;

  const autoDC =
    effectiveLevel !== "" && effectiveRarity !== ""
      ? calculateCraftingDC(Number(effectiveLevel), effectiveRarity, Number(dcAdjustment) || 0)
      : "";
  const setupDays = calculateSetupDays({ hasFormula, formulaOption });
  const craftingInput: CraftingInput = {
    character,
    clientName,
    clientDiscordId,
    discordRollLink: normalizeDiscordRollLink(discordRollLink) ?? "",
    itemName: magicResult?.name ?? itemName,
    itemLevel: Number(effectiveLevel),
    itemRarity: effectiveRarity,
    itemCategory,
    itemBulk,
    itemCost: upgradeCost ?? Number(effectiveCost),
    runeTransfer: matchedItem?.isRune ? runeTransfer || undefined : undefined,
    runeTransferTarget: matchedItem?.runeTarget ?? undefined,
    runestoneCost,
    upgradeFrom: upgradeEnabled ? selectedPrior.name : undefined,
    quantity,
    ammunitionPackSize,
    hasFormula,
    formulaOption,
    startDate,
    characterLevel: Number(characterLevel),
    proficiency,
    useAssurance,
    naturalRoll: useAssurance ? "" : naturalRoll,
    craftingDC: craftingDC === "" ? Number(autoDC) : Number(craftingDC),
    dcAdjustment: Number(dcAdjustment) || 0,
    craftingRoll: useAssurance
      ? 10 + getProficiencyBonus(Number(characterLevel), proficiency)
      : Number(craftingRoll),
    setupDays,
    additionalDays: Number(additionalDays) || 0,
    costModifier,
    craftingFee: addCraftingFee ? { overrideGp: feeOverride.trim() === "" ? undefined : Number(feeOverride) } : undefined,
    preciousMaterial: materialResult ? { name: materialLabel(selectedMaterial),
      grade: gradeLabels[selectedGrade], minimumGpPerItem: materialResult.minimum } : undefined,
  };

  const resultType = getResultType(craftingInput.craftingDC, craftingInput.craftingRoll, craftingInput.naturalRoll);
  const showEstimate = effectiveCost !== "" && characterLevel !== "" &&
    (useAssurance || craftingRoll !== "") && !materialError;
  const preview = { craftingInput, autoDC, resultType };
  try {
    const costs = calculateOrderCosts(craftingInput, resultType);
    return {
      ...preview,
      minimumEstimate: showEstimate ? minimumCostEstimate(craftingInput, resultType, costs) : null,
      automaticFee: costs.totalReduction / 100,
      currentOrderCost: costs.finalCost,
    };
  } catch {
    // Incomplete cost expressions are allowed while typing. Only show errors on submit.
    return { ...preview, minimumEstimate: null, automaticFee: 0, currentOrderCost: 0 };
  }
}

export type ResolvedCrafting = ReturnType<typeof resolveCrafting>;

export function getOrderError(form: OrderForm, item: ResolvedItem): string {
  const { addCraftingFee, feeOverride, clientDiscordId, discordRollLink, costModifier } = form;
  const feeError = addCraftingFee && feeOverride.trim() !== "" &&
    (!Number.isFinite(Number(feeOverride)) || Number(feeOverride) < 0)
    ? "Enter a nonnegative crafting fee in gp." : "";
  const clientIdError = clientDiscordId.trim() && !/^\d+$/.test(clientDiscordId.trim())
    ? "Enter the Discord user ID as digits only." : "";
  const rollLinkError = discordRollLink.trim() && !normalizeDiscordRollLink(discordRollLink)
    ? "Enter a Discord message link." : "";
  return item.materialError || item.upgradeError || getCostModifierError(costModifier) ||
    feeError || clientIdError || rollLinkError;
}
