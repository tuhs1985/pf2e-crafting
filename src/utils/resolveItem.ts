import type { ItemFields } from "./orderForm";
import { findItem, upgradeSources } from "./itemCatalog";
import { magicEquipmentKind, magicEquipmentOptions, applyMagicEquipment } from "./magicEquipment";
import { materialRows, materialKind, findMaterial, parseCarriedBulk, applyMaterial } from "./materials";

export const emptyItem: ItemFields = {
  itemName: "", itemLevel: "", itemRarity: "", itemCategory: "", itemBulk: "", itemCost: "",
  costModifier: "", useMaterial: false, useMagic: false, magicIndex: 0, useUpgrade: false,
  upgradeChoice: 0, runeTransfer: "", selectedMaterial: "silver", selectedGrade: "low",
  quantity: 1, hasFormula: true, formulaOption: "",
};

// Keep custom fields while typing a partial or homebrew name.
export function itemSelection(previous: string, itemName: string, match = findItem(itemName)): Partial<ItemFields> {
  const patch: Partial<ItemFields> = { itemName };
  if (previous !== itemName) {
    patch.useMaterial = false;
    patch.useMagic = false;
    patch.useUpgrade = false;
    patch.runeTransfer = "";
  }
  if (match) {
    patch.itemLevel = String(match.level);
    patch.itemRarity = match.rarity;
    patch.itemCategory = match.category;
    patch.itemBulk = match.bulk;
    patch.itemCost = String(match.cost);
  }
  return patch;
}

export function resolveItem(fields: ItemFields) {
  const {
    itemName, itemLevel, itemRarity, itemCategory, itemBulk, itemCost, useMaterial, useMagic,
    magicIndex, useUpgrade, upgradeChoice, runeTransfer, selectedMaterial, selectedGrade,
  } = fields;

  const matchedItem = findItem(itemName);
  const isBatchItem =
    matchedItem?.consumable ||
    itemCategory.toLowerCase() === "consumable" ||
    itemCategory.toLowerCase() === "ammo";
  const maxBatch = isBatchItem ? 24 : 1;
  const ammunitionPackSize = matchedItem?.itemType === "ammo" && matchedItem.pricePer > 1
    ? matchedItem.pricePer : 1;

  const itemType = matchedItem?.itemType ?? itemCategory.trim().toLowerCase();
  const kind = materialKind(itemType, matchedItem?.baseItem, matchedItem?.canCustomizeMaterial ?? true);
  const showMaterialOption = kind !== null;
  const magicKind = magicEquipmentKind(itemType, matchedItem?.canCustomizeMaterial ?? true, matchedItem?.materialType);
  const magicOptions = magicKind ? magicEquipmentOptions[magicKind] : [];
  const magicOption = magicOptions[magicIndex] ?? magicOptions[0];
  const magicEnabled = useMagic && magicKind !== null && !!magicOption;
  const materialEnabled = useMaterial && kind !== null && !magicEnabled;
  const customized = materialEnabled || magicEnabled;
  const magicResult = magicEnabled ? applyMagicEquipment(magicOption, {
    name: itemName, level: Number(itemLevel), rarity: itemRarity,
  }) : null;
  const availableMaterials = [...new Set(materialRows.filter(row => row.kind === kind).map(row => row.material))];
  const availableGrades = materialRows.filter(row => row.kind === kind && row.material === selectedMaterial);
  const materialRow = kind ? findMaterial(kind, selectedMaterial, selectedGrade) : undefined;
  const carriedBulk = itemType === "shield" ? 0 : kind
    ? matchedItem && itemBulk === matchedItem.bulk && matchedItem.carriedBulk !== null
      ? matchedItem.carriedBulk : parseCarriedBulk(itemBulk, kind)
    : null;
  const materialError = materialEnabled
    ? !materialRow ? "Choose a material and grade with pricing data."
      : carriedBulk === null ? "Enter Bulk as a number, L, or a dash for material pricing." : ""
    : "";
  const materialResult = materialEnabled && materialRow && carriedBulk !== null
    ? applyMaterial(materialRow, { carriedBulk, price: Number(itemCost), level: Number(itemLevel),
      rarity: itemRarity, existingMaterial: matchedItem?.materialType, existingGrade: matchedItem?.materialGrade })
    : null;
  const effectiveLevel = magicResult?.level ?? materialResult?.level ?? itemLevel;
  const effectiveRarity = magicResult?.rarity ?? materialResult?.rarity ?? itemRarity;
  const effectiveCost = magicResult?.price ?? materialResult?.price ?? itemCost;
  const upgradeOptions = (isBatchItem ? [] : magicEnabled
    ? magicOptions.slice(0, magicIndex).map(option => ({ name: `${itemName} (${option.label})`, cost: option.price }))
    : !materialEnabled && matchedItem && !matchedItem.consumable
      ? upgradeSources(matchedItem) : [])
    .sort((a, b) => b.cost - a.cost);
  const upgradeEnabled = useUpgrade && runeTransfer === "" && upgradeOptions.length > 0;
  const selectedPrior = upgradeOptions[upgradeChoice] ?? upgradeOptions[0];
  const targetCost = Number(effectiveCost);
  const upgradeCost = upgradeEnabled && selectedPrior && Number.isFinite(targetCost)
    ? Math.max(0, Number((targetCost - selectedPrior.cost).toFixed(8))) : null;
  const upgradeError = upgradeEnabled && (upgradeCost === null || upgradeCost <= 0)
    ? "The target price must be higher than the owned version's price." : "";
  return {
    matchedItem, maxBatch, ammunitionPackSize, kind, showMaterialOption, magicKind,
    magicOptions, magicEnabled, magicResult, materialEnabled, customized, availableMaterials,
    availableGrades, materialError, materialResult, effectiveLevel, effectiveRarity, effectiveCost,
    upgradeOptions, upgradeEnabled, selectedPrior, upgradeCost, upgradeError,
  };
}

export type ResolvedItem = ReturnType<typeof resolveItem>;
