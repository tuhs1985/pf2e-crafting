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
