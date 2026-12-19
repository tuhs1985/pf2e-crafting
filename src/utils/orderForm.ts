import type { Proficiency } from "./crafting";

// The flat field names are part of the saved batch v1 format.
export interface CharacterFields {
  character: string;
  characterLevel: string;
  proficiency: Proficiency;
}

export interface ItemFields {
  itemName: string;
  itemLevel: string;
  itemRarity: string;
  itemCategory: string;
  itemBulk: string;
  itemCost: string;
  costModifier: string;
  useMaterial: boolean;
  useMagic: boolean;
  magicIndex: number;
  useUpgrade: boolean;
  upgradeChoice: number;
  runeTransfer: "" | "item" | "runestone";
  selectedMaterial: string;
  selectedGrade: string;
  quantity: number;
  hasFormula: boolean;
  formulaOption: "" | "buy" | "work";
}

export interface CraftingFields {
  clientName: string;
  clientDiscordId: string;
  startDate: string;
  additionalDays: string;
  useAssurance: boolean;
  naturalRoll: "" | "20" | "1";
  craftingDC: string;
  dcAdjustment: string;
  craftingRoll: string;
  discordRollLink: string;
  addCraftingFee: boolean;
  feeOverride: string;
}

export type OrderForm = CharacterFields & ItemFields & CraftingFields;

function getTodayDateString(): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export type NextOrderDefaults = Pick<CraftingFields, "clientName" | "clientDiscordId" | "startDate">;

// Only the first order starts on today's date. Later drafts can be undated.
export function newOrder(
  { character, characterLevel, proficiency }: CharacterFields,
  defaults?: NextOrderDefaults,
): OrderForm {
  return {
    character, characterLevel, proficiency,
    clientName: defaults?.clientName ?? "", clientDiscordId: defaults?.clientDiscordId ?? "",
    itemName: "", itemLevel: "", itemRarity: "", itemCategory: "", itemBulk: "", itemCost: "",
    costModifier: "", useMaterial: false, useMagic: false, magicIndex: 0, useUpgrade: false,
    upgradeChoice: 0, runeTransfer: "", selectedMaterial: "silver", selectedGrade: "low",
    quantity: 1, hasFormula: true, formulaOption: "",
    startDate: defaults?.startDate ?? "", additionalDays: "", useAssurance: false, naturalRoll: "",
    craftingDC: "", dcAdjustment: "", craftingRoll: "", discordRollLink: "",
    addCraftingFee: false, feeOverride: "",
  };
}

export function initialOrder(): OrderForm {
  return newOrder(
    { character: "", characterLevel: "", proficiency: "trained" },
    { clientName: "", clientDiscordId: "", startDate: getTodayDateString() },
  );
}
