import CharacterSaves from "./CharacterSaves";
import { magicEquipmentKind, magicEquipmentOptions, applyMagicEquipment } from "./utils/magicEquipment";
import { useState, useRef, useEffect } from "react";
import type { Proficiency, CraftingInput } from "./utils/crafting";
import {
  getProficiencyBonus,
  getResultType,
  calculateCraftingDC,
  calculateEndDate,
  calculateSetupDays,
  calculateOrderCosts,
  minimumCostEstimate,
  formatSummary,
  getCostModifierError,
  normalizeDiscordRollLink,
} from "./utils/crafting";
import itemsDbRaw from "./data/items.db.json";
import PopoverHelp from "./PopoverHelp";
import { formatSheetRow } from "./utils/sheetOutput";
import { defaultSheetLayout, formatLayoutRow, formatLayoutWithHeaders, parseSheetLayout,
  serializeSheetLayout, validateSheetLayout, isNumericSheetColumn, type SheetLayout } from "./utils/sheetLayout";
import { storageKey, profileKey, parseProfiles, serializeProfiles, validateSheetTemplates,
  type SheetTemplate } from "./utils/characterProfiles";
import "./App.css";
import { BATCH_STORAGE_KEY, parseBatch, orderEndDate, orderConflicts, replaceOrder, nextOrderDefaults,
  batchSummary, batchSheet, type BatchOrder, type OrderForm } from "./utils/batchOrders";
import { materialRows, materialKind, materialLabel, gradeLabels, findMaterial,
  parseCarriedBulk, applyMaterial } from "./utils/materials";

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
type ItemDbEntry = {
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

export function ReturnButton() {
  const [expanded, setExpanded] = useState(false);

  // Only used for touch devices
  const handleTouchEnd = (e: React.TouchEvent<HTMLAnchorElement>) => {
    if (!expanded) {
      e.preventDefault();
      setExpanded(true);
    }
    // If already expanded, allow navigation
  };

  return (
    <a
      href="https://tools.tuhsrpg.com/"
      className={`return-btn${expanded ? " expanded" : ""}`}
      onTouchEnd={handleTouchEnd}
    >
      <span className="dots">&#8942;</span>
      <span className="arrow">&larr;</span>
      <span className="return-text">Return</span>
    </a>
  );
}

// Detects if the app is running as an installed PWA (standalone)
function useIsStandalone() {
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    const checkStandalone = () =>
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches ||
      // @ts-ignore
      window.navigator.standalone === true;

    setIsStandalone(checkStandalone());

    // Listen for changes to display-mode (in case user adds to home screen while open)
    const mq = window.matchMedia('(display-mode: standalone)');
    const handler = () => setIsStandalone(checkStandalone());
    if (mq.addEventListener) {
      mq.addEventListener('change', handler);
    } else if (mq.addListener) {
      mq.addListener(handler);
    }
    return () => {
      if (mq.removeEventListener) {
        mq.removeEventListener('change', handler);
      } else if (mq.removeListener) {
        mq.removeListener(handler);
      }
    };
  }, []);

  return isStandalone;
}

function getItemSuggestions(query: string, items: ItemDbEntry[]): ItemDbEntry[] {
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
function getRaritySuggestions(query: string): string[] {
  if (!query) return RARITIES;
  const lower = query.toLowerCase();
  return RARITIES.filter(r => r.startsWith(lower));
}

function getTodayDateString(): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function App() {
  const [initialBatch] = useState(() => {
    try {
      const saved = localStorage.getItem(BATCH_STORAGE_KEY);
      return { session: saved ? parseBatch(saved) : null, error: "" };
    } catch { return { session: null, error: "The saved batch could not be loaded. Start a new batch to replace it." }; }
  });
  const [batchActive, setBatchActive] = useState(!!initialBatch.session);
  const [batchOrders, setBatchOrders] = useState<BatchOrder[]>(initialBatch.session?.orders ?? []);
  const [editingBatchId, setEditingBatchId] = useState<string | null>(initialBatch.session?.editingId ?? null);
  const [pendingBatchOrder, setPendingBatchOrder] = useState<BatchOrder | null>(null);
  const [batchNotice, setBatchNotice] = useState(initialBatch.error);
  const [batchHydrated, setBatchHydrated] = useState(false);
  const batchDraftBeforeEdit = useRef<OrderForm | null>(initialBatch.session?.beforeEdit ?? null);
  const [addCraftingFee, setAddCraftingFee] = useState(false);
  const [feeOverride, setFeeOverride] = useState("");
  const [character, setCharacter] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientDiscordId, setClientDiscordId] = useState("");
  const [itemName, setItemName] = useState("");
  const [itemLevel, setItemLevel] = useState<string>("");
  const [itemRarity, setItemRarity] = useState("");
  const [itemCategory, setItemCategory] = useState("");
  const [itemBulk, setItemBulk] = useState("");
  const [itemCost, setItemCost] = useState<string>("");
  const [costModifier, setCostModifier] = useState<string>("");
  const [useMaterial, setUseMaterial] = useState(false);
  const [useMagic, setUseMagic] = useState(false);
  const [magicIndex, setMagicIndex] = useState(0);
  const [useUpgrade, setUseUpgrade] = useState(false);
  const [runeTransfer, setRuneTransfer] = useState<"" | "item" | "runestone">("");
  const [upgradeChoice, setUpgradeChoice] = useState(0);
  const [selectedMaterial, setSelectedMaterial] = useState("silver");
  const [selectedGrade, setSelectedGrade] = useState("low");
  const [quantity, setQuantity] = useState(1);
  const [hasFormula, setHasFormula] = useState(true);
  const [formulaOption, setFormulaOption] = useState<"buy" | "work" | "">("");
  const [startDate, setStartDate] = useState(getTodayDateString());
  const [additionalDays, setAdditionalDays] = useState<string>("");
  const [characterLevel, setCharacterLevel] = useState<string>("");
  const [proficiency, setProficiency] = useState<Proficiency>("trained");
  const [useAssurance, setUseAssurance] = useState(false);
  const [naturalRoll, setNaturalRoll] = useState<"" | "20" | "1">("");
  const [craftingDC, setCraftingDC] = useState<string>("");
  const [dcAdjustment, setDcAdjustment] = useState<string>("");
  const [craftingRoll, setCraftingRoll] = useState<string>("");
  const [discordRollLink, setDiscordRollLink] = useState("");
  const [output, setOutput] = useState("");
  const [sheetRow, setSheetRow] = useState("");
  const [sheetLayout, setSheetLayout] = useState<SheetLayout>(defaultSheetLayout);
  const [sheetTemplates, setSheetTemplates] = useState<SheetTemplate[]>([
    { name: "Default", layout: defaultSheetLayout() },
  ]);
  const [activeSheetTemplate, setActiveSheetTemplate] = useState("Default");
  const [creatingSheetTemplate, setCreatingSheetTemplate] = useState(false);
  const [newSheetTemplateName, setNewSheetTemplateName] = useState("");
  const [editingSheetLayout, setEditingSheetLayout] = useState(false);
  const [layoutNotice, updateLayoutNotice] = useState("");
  const layoutNoticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function setLayoutNotice(message: string) {
    if (layoutNoticeTimer.current !== null) clearTimeout(layoutNoticeTimer.current);
    layoutNoticeTimer.current = null;
    updateLayoutNotice(message);
  }
  useEffect(() => {
    if (!layoutNotice) return;
    const dismiss = () => {
      if (layoutNoticeTimer.current !== null) return;
      layoutNoticeTimer.current = setTimeout(() => {
        layoutNoticeTimer.current = null;
        updateLayoutNotice("");
      }, 0);
    };
    const events = ["click", "keyup", "input", "change", "scroll", "wheel", "touchmove"];
    for (const event of events) document.addEventListener(event, dismiss, { capture: true, passive: true });
    return () => {
      if (layoutNoticeTimer.current !== null) clearTimeout(layoutNoticeTimer.current);
      layoutNoticeTimer.current = null;
      for (const event of events) document.removeEventListener(event, dismiss, true);
    };
  }, [layoutNotice]);
  const layoutInput = useRef<HTMLInputElement>(null);
  const [outputMode, setOutputMode] = useState<"summary" | "sheet">("summary");
  const [copyNotice, setCopyNotice] = useState("");
  const [modifierNotice, setModifierNotice] = useState("");
  const modifierNoticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (modifierNoticeTimer.current !== null) clearTimeout(modifierNoticeTimer.current);
  }, []);
  const [showInstructions, setShowInstructions] = useState(false);

  // Autocomplete state
  const [itemSuggestions, setItemSuggestions] = useState<ItemDbEntry[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suggestionsRef = useRef<HTMLUListElement>(null);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);

  // Rarity autocomplete state
  const [raritySuggestions, setRaritySuggestions] = useState<string[]>([]);
  const [showRaritySuggestions, setShowRaritySuggestions] = useState(false);
  const rarityRef = useRef<HTMLUListElement>(null);

  // PWA standalone detection
  const isStandalone = useIsStandalone();

  function restoreOrderForm(form: OrderForm) {
    setCharacter(form.character); setCharacterLevel(form.characterLevel); setProficiency(form.proficiency);
    setClientName(form.clientName); setClientDiscordId(form.clientDiscordId);
    setItemName(form.itemName); setItemLevel(form.itemLevel); setItemRarity(form.itemRarity);
    setItemCategory(form.itemCategory); setItemBulk(form.itemBulk); setItemCost(form.itemCost);
    setCostModifier(form.costModifier); setUseMaterial(form.useMaterial); setUseMagic(form.useMagic);
    setMagicIndex(form.magicIndex); setUseUpgrade(form.useUpgrade); setUpgradeChoice(form.upgradeChoice);
    setRuneTransfer(form.runeTransfer); setSelectedMaterial(form.selectedMaterial); setSelectedGrade(form.selectedGrade);
    setQuantity(form.quantity); setHasFormula(form.hasFormula); setFormulaOption(form.formulaOption);
    setStartDate(form.startDate); setAdditionalDays(form.additionalDays); setUseAssurance(form.useAssurance);
    setNaturalRoll(form.naturalRoll); setCraftingDC(form.craftingDC); setDcAdjustment(form.dcAdjustment);
    setCraftingRoll(form.craftingRoll); setDiscordRollLink(form.discordRollLink);
    setAddCraftingFee(form.addCraftingFee); setFeeOverride(form.feeOverride);
    setShowSuggestions(false); setShowRaritySuggestions(false); setPendingBatchOrder(null);
  }

  useEffect(() => {
    if (initialBatch.session) {
      restoreOrderForm(initialBatch.session.draft);
      try {
        const saved = localStorage.getItem(storageKey);
        const profile = saved ? parseProfiles(saved).find(p => profileKey(p.name) === profileKey(initialBatch.session!.draft.character)) : undefined;
        if (profile) {
          const templates = profile.sheetTemplates ?? [{ name: "Default", layout: profile.sheetLayout ?? defaultSheetLayout() }];
          const active = profile.activeSheetTemplate ?? "Default";
          setSheetTemplates(templates); setActiveSheetTemplate(active);
          setSheetLayout(templates.find(template => template.name === active)!.layout);
        }
      } catch { /* The batch remains usable with the default sheet layout. */ }
    }
    setBatchHydrated(true);
    // Only hydrate once; later edits are owned by the form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function resetOrderFields(defaults?: Pick<OrderForm, "clientName" | "clientDiscordId" | "startDate">) {
    setClientName(defaults?.clientName ?? ""); setClientDiscordId(defaults?.clientDiscordId ?? "");
    setItemName(""); setItemLevel("");
    setItemRarity(""); setItemCategory(""); setItemBulk(""); setItemCost("");
    setCostModifier(""); setUseMaterial(false); setUseMagic(false); setMagicIndex(0);
    setUseUpgrade(false); setUpgradeChoice(0); setRuneTransfer("");
    setSelectedMaterial("silver"); setSelectedGrade("low"); setQuantity(1);
    setHasFormula(true); setFormulaOption(""); setStartDate(defaults?.startDate ?? ""); setAdditionalDays("");
    setUseAssurance(false); setNaturalRoll(""); setCraftingDC(""); setDcAdjustment("");
    setCraftingRoll(""); setDiscordRollLink(""); setAddCraftingFee(false); setFeeOverride("");
    setShowSuggestions(false); setShowRaritySuggestions(false); setPendingBatchOrder(null);
  }

  // Handle input for autocomplete/search
  function resetItemOptions() {
    setUseMaterial(false);
    setUseMagic(false);
    setUseUpgrade(false);
    setRuneTransfer("");
  }

  function handleItemNameChange(val: string) {
    if (val !== itemName) resetItemOptions();
    setItemName(val);
    const matches = getItemSuggestions(val, items as ItemDbEntry[]);
    setItemSuggestions(matches);
    setShowSuggestions(!!val && matches.length > 0);
    setActiveSuggestionIndex(-1);

    // If exact match, autofill; if not, clear autofill fields
    const exact = matches.find(i => i.name.toLowerCase() === val.toLowerCase());
    if (exact) {
      setItemLevel(String(exact.level));
      setItemRarity(exact.rarity);
      setItemCategory(exact.category);
      setItemBulk(exact.bulk);
      setItemCost(String(exact.cost));
    }
    // If not exact, don't autofill (let user edit fields)
  }

  function handleSuggestionClick(item: ItemDbEntry) {
    if (item.name !== itemName) resetItemOptions();
    setItemName(item.name);
    setItemLevel(String(item.level));
    setItemRarity(item.rarity);
    setItemCategory(item.category);
    setItemBulk(item.bulk);
    setItemCost(String(item.cost));
    setShowSuggestions(false);
    setActiveSuggestionIndex(-1);
  }

  // Keyboard navigation for item suggestions
  function handleItemNameKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!showSuggestions || itemSuggestions.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveSuggestionIndex(i =>
        i < itemSuggestions.length - 1 ? i + 1 : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveSuggestionIndex(i =>
        i > 0 ? i - 1 : itemSuggestions.length - 1
      );
    } else if (e.key === "Enter" || e.key === "Tab") {
      if (activeSuggestionIndex >= 0 && activeSuggestionIndex < itemSuggestions.length) {
        e.preventDefault();
        handleSuggestionClick(itemSuggestions[activeSuggestionIndex]);
      }
    } else if (e.key === "Escape") {
      setShowSuggestions(false);
      setActiveSuggestionIndex(-1);
    }
  }

  // Rarity autocomplete handlers
  function handleRarityChange(val: string) {
    setItemRarity(val);
    const suggestions = getRaritySuggestions(val);
    setRaritySuggestions(suggestions);
    setShowRaritySuggestions(!!val && suggestions.length > 0);
  }

  function handleRaritySuggestionClick(rarity: string) {
    setItemRarity(rarity);
    setShowRaritySuggestions(false);
  }

  // Use consumable field for batch logic
  const matchedItem = items.find(
    (i: ItemDbEntry) => i.name.toLowerCase() === itemName.toLowerCase()
  );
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
      ? matchedItem.upgradeFrom.map(index => items[index]) : [])
    .sort((a, b) => b.cost - a.cost);
  const upgradeEnabled = useUpgrade && runeTransfer === "" && upgradeOptions.length > 0;
  const selectedPrior = upgradeOptions[upgradeChoice] ?? upgradeOptions[0];
  const targetCost = Number(effectiveCost);
  const upgradeCost = upgradeEnabled && selectedPrior && Number.isFinite(targetCost)
    ? Math.max(0, Number((targetCost - selectedPrior.cost).toFixed(8))) : null;
  const upgradeError = upgradeEnabled && (upgradeCost === null || upgradeCost <= 0)
    ? "The target price must be higher than the owned version's price." : "";


  // Auto-calculate DC if item fields change
  const autoDC =
    effectiveLevel !== "" && effectiveRarity !== ""
      ? calculateCraftingDC(Number(effectiveLevel), effectiveRarity, Number(dcAdjustment) || 0)
      : "";

  // Calculate setup days inline: 1 day default, +1 if no formula and working extra day
  const setupDays = calculateSetupDays({ hasFormula, formulaOption });

  const orderForm: OrderForm = {
    character, characterLevel, proficiency, clientName, clientDiscordId, itemName, itemLevel,
    itemRarity, itemCategory, itemBulk, itemCost, costModifier, useMaterial, useMagic, magicIndex,
    useUpgrade, upgradeChoice, runeTransfer, selectedMaterial, selectedGrade, quantity,
    hasFormula, formulaOption, startDate, additionalDays, useAssurance, naturalRoll,
    craftingDC, dcAdjustment, craftingRoll, discordRollLink, addCraftingFee, feeOverride,
  };
  const batchDraftJson = JSON.stringify(orderForm);
  useEffect(() => {
    if (!batchHydrated || !batchActive) return;
    try {
      localStorage.setItem(BATCH_STORAGE_KEY, JSON.stringify({ version: 1, orders: batchOrders,
        draft: JSON.parse(batchDraftJson), editingId: editingBatchId,
        beforeEdit: batchDraftBeforeEdit.current ?? undefined }));
    } catch { setBatchNotice("Browser storage is unavailable or full. Keep this tab open until you copy your batch."); }
  }, [batchActive, batchOrders, editingBatchId, batchHydrated, batchDraftJson]);

  // Setup days (auto, not user-editable)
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
    runestoneCost: items.find(item => item.name === "Runestone")?.cost ?? 3,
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
    costModifier: costModifier,
    craftingFee: addCraftingFee ? { overrideGp: feeOverride.trim() === "" ? undefined : Number(feeOverride) } : undefined,
    preciousMaterial: materialResult ? { name: materialLabel(selectedMaterial),
      grade: gradeLabels[selectedGrade], minimumGpPerItem: materialResult.minimum } : undefined,
  };

  let minimumEstimate: ReturnType<typeof minimumCostEstimate> = null;
  let currentOrderCost = 0;
  let automaticFee = 0;
  try {
    if (effectiveCost !== "" && characterLevel !== "" && (useAssurance || craftingRoll !== "") && !materialError) {
      minimumEstimate = minimumCostEstimate(craftingInput,
        getResultType(craftingInput.craftingDC, craftingInput.craftingRoll, craftingInput.naturalRoll));
    }
    const orderCosts = calculateOrderCosts(craftingInput,
      getResultType(craftingInput.craftingDC, craftingInput.craftingRoll, craftingInput.naturalRoll));
    automaticFee = orderCosts.totalReduction / 100;
    currentOrderCost = orderCosts.finalCost;
  } catch { /* Cost Mod errors are reported on Generate. */ }
  const feeError = addCraftingFee && feeOverride.trim() !== "" &&
    (!Number.isFinite(Number(feeOverride)) || Number(feeOverride) < 0)
    ? "Enter a nonnegative crafting fee in gp." : "";
  const clientIdError = clientDiscordId.trim() && !/^\d+$/.test(clientDiscordId.trim())
    ? "Enter the Discord user ID as digits only." : "";
  const rollLinkError = discordRollLink.trim() && !normalizeDiscordRollLink(discordRollLink)
    ? "Enter a Discord message link." : "";

  // Calculate result and summary
  function acceptBatchOrder(order: BatchOrder, allowOverlap = false) {
    if (!allowOverlap && orderConflicts(order, batchOrders).length > 0) {
      setPendingBatchOrder(order);
      return;
    }
    const nextOrders = replaceOrder(batchOrders, { ...order, overlapAllowed: allowOverlap });
    setBatchOrders(nextOrders);
    if (batchDraftBeforeEdit.current) restoreOrderForm(batchDraftBeforeEdit.current);
    else resetOrderFields(nextOrderDefaults(nextOrders, order.form));
    setEditingBatchId(null); batchDraftBeforeEdit.current = null;
    setBatchNotice("");
  }
  function editBatchOrder(order: BatchOrder) {
    if (editingBatchId && editingBatchId !== order.id && !window.confirm("Discard the current unsaved order edits?")) return;
    if (!editingBatchId) batchDraftBeforeEdit.current = orderForm;
    restoreOrderForm(order.form); setEditingBatchId(order.id); setBatchNotice("");
    document.getElementById("item-name")?.focus();
  }
  function cancelBatchEdit() {
    if (batchDraftBeforeEdit.current) restoreOrderForm(batchDraftBeforeEdit.current);
    else resetOrderFields();
    setEditingBatchId(null); batchDraftBeforeEdit.current = null; setPendingBatchOrder(null);
  }
  function clearBatch() {
    if (!window.confirm("Clear this batch and its saved draft?")) return;
    try { localStorage.removeItem(BATCH_STORAGE_KEY); setBatchNotice(""); }
    catch { setBatchNotice("The batch was cleared from this tab, but browser storage could not be cleared."); }
    setBatchActive(false); setBatchOrders([]); setEditingBatchId(null);
    setPendingBatchOrder(null); batchDraftBeforeEdit.current = null;
    resetOrderFields(); setOutput(""); setSheetRow("");
  }
  async function copyBatch(kind: "summary" | "sheet", headers = false) {
    try {
      await navigator.clipboard.writeText(kind === "summary" ? batchSummary(batchOrders) : batchSheet(batchOrders, sheetLayout, headers));
      setCopyNotice(kind === "summary" ? "Discord batch copied!" : "Sheet batch copied!");
      setTimeout(() => setCopyNotice(""), 2000);
    } catch { setBatchNotice("Could not copy. Select the batch preview and copy it manually."); }
  }
  const handleGenerate = () => {
    if (modifierNoticeTimer.current !== null) clearTimeout(modifierNoticeTimer.current);
    const costModifierError = materialError || upgradeError || getCostModifierError(costModifier) || feeError || clientIdError || rollLinkError;
    if (costModifierError) {
      setCopyNotice("");
      setModifierNotice(costModifierError);
      modifierNoticeTimer.current = setTimeout(() => setModifierNotice(""), 5000);
      return;
    }
    setModifierNotice("");
    if (batchActive) {
      if (batchOrders.length >= 100 && !editingBatchId) {
        setBatchNotice("This batch is full (100 orders). Copy it and start a new batch.");
        return;
      }
      acceptBatchOrder({ id: editingBatchId ?? crypto.randomUUID(), input: structuredClone(craftingInput),
        form: structuredClone(orderForm), overlapAllowed: false });
      return;
    }
    const resultType = getResultType(
      craftingInput.craftingDC,
      craftingInput.craftingRoll,
      craftingInput.naturalRoll
    );
    const endDate = calculateEndDate(
      craftingInput.startDate,
      craftingInput.setupDays,
      craftingInput.additionalDays
    );
    const summary = formatSummary(craftingInput, resultType, endDate);
    setOutput(summary);
    setSheetRow(formatSheetRow(craftingInput, resultType, endDate));
    setOutputMode("summary");
    navigator.clipboard.writeText(summary).then(() => {
      setCopyNotice("Summary copied to clipboard!");
      setTimeout(() => setCopyNotice(""), 2000);
    });
  };

  const copySelectedOutput = () => {
    if (batchActive) { void copyBatch(outputMode); return; }
    const selected = outputMode === "sheet" ? formatLayoutRow(sheetRow, sheetLayout) : output;
    if (!selected) return;
    navigator.clipboard.writeText(selected).then(() => {
      setCopyNotice(outputMode === "sheet" ? "Sheet row copied to clipboard!" : "Summary copied to clipboard!");
      setTimeout(() => setCopyNotice(""), 2000);
    });
  };

  const copySheetWithHeaders = () => {
    if (batchActive) { void copyBatch("sheet", true); return; }
    if (!sheetRow) return;
    navigator.clipboard.writeText(formatLayoutWithHeaders(sheetRow, sheetLayout)).then(() => {
      setCopyNotice("Sheet headers and row copied!");
      setTimeout(() => setCopyNotice(""), 2000);
    });
  };

  const updateSheetColumn = (id: SheetLayout[number]["id"], change: Partial<SheetLayout[number]>) => {
    setLayoutNotice("");
    setSheetLayout(current => current.map(column => column.id === id ? { ...column, ...change } : column));
  };
  const moveSheetColumn = (index: number, direction: -1 | 1) => {
    const next = [...sheetLayout];
    const swap = index + direction;
    if (swap < 0 || swap >= next.length) return;
    [next[index], next[swap]] = [next[swap], next[index]];
    setLayoutNotice("");
    setSheetLayout(next);
  };
  const addBlankColumn = () => {
    const ids = sheetLayout.filter(column => typeof column.id === "string");
    if (ids.length >= 20) { setLayoutNotice("A layout can have up to 20 blank columns."); return; }
    const nextId = Math.max(0, ...ids.map(column => Number(String(column.id).slice(6)))) + 1;
    setSheetLayout([...sheetLayout, { id: `blank-${nextId}`, label: "", enabled: true }]);
    setLayoutNotice("");
  };
  const removeBlankColumn = (id: string) => {
    setSheetLayout(sheetLayout.filter(column => column.id !== id));
    setLayoutNotice("");
  };
  const selectSheetTemplate = (name: string) => {
    const current = sheetTemplates.find(template => template.name === activeSheetTemplate);
    const next = sheetTemplates.find(template => template.name === name);
    if (!next) return;
    if (current && JSON.stringify(sheetLayout) !== JSON.stringify(current.layout) &&
      !window.confirm("Discard unsaved changes to this sheet template?")) return;
    setLayoutNotice("");
    try {
      const text = localStorage.getItem(storageKey);
      const profiles = text ? parseProfiles(text) : [];
      const index = profiles.findIndex(profile => profileKey(profile.name) === profileKey(character));
      if (index >= 0 && profiles[index].sheetTemplates?.some(template => template.name === name)) {
        profiles[index] = { ...profiles[index], activeSheetTemplate: name, sheetLayout: next.layout };
        localStorage.setItem(storageKey, serializeProfiles(profiles));
      }
    } catch (error) {
      setLayoutNotice(error instanceof Error ? error.message : "Could not remember the selected template.");
    }
    setActiveSheetTemplate(name);
    setSheetLayout(next.layout);
  };
  const deleteSheetTemplate = () => {
    if (activeSheetTemplate === "Default" ||
      !window.confirm(`Delete the ${activeSheetTemplate} sheet template?`)) return;
    try {
      const remaining = validateSheetTemplates(sheetTemplates.filter(template => template.name !== activeSheetTemplate));
      const fallback = remaining.find(template => template.name === "Default")!;
      const text = localStorage.getItem(storageKey);
      const profiles = text ? parseProfiles(text) : [];
      const index = profiles.findIndex(profile => profileKey(profile.name) === profileKey(character));
      if (index >= 0) {
        profiles[index] = { ...profiles[index], sheetLayout: fallback.layout,
          sheetTemplates: remaining, activeSheetTemplate: "Default" };
        localStorage.setItem(storageKey, serializeProfiles(profiles));
      }
      setSheetTemplates(remaining);
      setActiveSheetTemplate("Default");
      setSheetLayout(fallback.layout);
      setLayoutNotice("Sheet template deleted.");
    } catch (error) { setLayoutNotice(error instanceof Error ? error.message : "Could not delete template."); }
  };
  const saveSheetLayout = () => {
    try {
      const text = localStorage.getItem(storageKey);
      const profiles = text ? parseProfiles(text) : [];
      const key = profileKey(character);
      const index = profiles.findIndex(profile => profileKey(profile.name) === key);
      if (!key || index < 0) throw new Error("Save this character first, then save the sheet layout.");
      const layout = validateSheetLayout(sheetLayout);
      const templateName = creatingSheetTemplate ? newSheetTemplateName.trim() : activeSheetTemplate;
      if (creatingSheetTemplate && sheetTemplates.some(template => profileKey(template.name) === profileKey(templateName))) {
        throw new Error("That template name is already in use.");
      }
      const templates = validateSheetTemplates(creatingSheetTemplate
        ? [...sheetTemplates, { name: templateName, layout }]
        : sheetTemplates.map(template => template.name === templateName ? { ...template, layout } : template));
      profiles[index] = { ...profiles[index], sheetLayout: layout,
        sheetTemplates: templates, activeSheetTemplate: templateName };
      localStorage.setItem(storageKey, serializeProfiles(profiles));
      setSheetTemplates(templates);
      setActiveSheetTemplate(templateName);
      setCreatingSheetTemplate(false);
      setNewSheetTemplateName("");
      setLayoutNotice(`${templateName} template saved for ${profiles[index].name}.`);
    } catch (error) { setLayoutNotice(error instanceof Error ? error.message : "Could not save layout."); }
  };
  const exportSheetLayout = () => {
    try {
      const url = URL.createObjectURL(new Blob([serializeSheetLayout(sheetLayout)], { type: "application/json" }));
      const link = document.createElement("a"); link.href = url; link.download = "pf2e-sheet-layout.json";
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      setLayoutNotice("Sheet layout download requested.");
    } catch (error) { setLayoutNotice(error instanceof Error ? error.message : "Could not export layout."); }
  };
  const importSheetLayout = async (file?: File) => {
    if (!file) return;
    try {
      if (file.size > 100_000) throw new Error("This layout file is too large.");
      setSheetLayout(parseSheetLayout(await file.text()));
      setEditingSheetLayout(true);
      setLayoutNotice("Sheet layout imported. Save it to your character if you want to keep it.");
    } catch (error) { setLayoutNotice(error instanceof Error ? error.message : "Could not import layout."); }
    finally { if (layoutInput.current) layoutInput.current.value = ""; }
  };
  const sheetPreviewCells = formatLayoutRow(sheetRow, sheetLayout).split("\t");
  const displayedOutput = batchActive ? batchSummary(batchOrders) : output;
  const batchSheetPreview = batchActive && batchOrders.length ? batchSheet(batchOrders, sheetLayout).split("\n") : [];
  const pendingConflicts = pendingBatchOrder ? orderConflicts(pendingBatchOrder, batchOrders) : [];

  // Click-away for rarity suggestions
  function handleRarityBlur() {
    setTimeout(() => setShowRaritySuggestions(false), 120);
  }

  return (
    <div className="app-container">
      <div className="inner-container">
        <div className="crafting-workspace">
        <div className="workspace-header">
		<div className="header-container" style={{ position: "relative" }}>
		  {!isStandalone && (
			<ReturnButton />
		  )}
		  <h1 style={{ textAlign: "center", margin: 0 }}>PF2e Crafting Generator</h1>
		</div>
        <div className="instructions-container">
          <button
            type="button"
            className="instructions-toggle"
            onClick={() => setShowInstructions((v) => !v)}
            aria-expanded={showInstructions}
            aria-controls="instructions-content"
          >
            {showInstructions ? "Hide Instructions" : "Show Instructions"}
          </button>
          {showInstructions && (
            <div className="instructions-content" id="instructions-content" style={{marginTop: "1em"}}>
              <h2>Quick start</h2>
              <ol>
                <li>Enter or load your character, then choose an item.</li>
                <li>Set the quantity, formula, dates, and roll or Assurance.</li>
                <li>For bundled ammunition, Packs counts bundles and Cost / 10 (or / 5) is the price for that many pieces. Output shows the total pieces.</li>
                <li>Generate Summary to preview and copy it. Choose Sheet row for spreadsheet output.</li>
              </ol>
              <details className="instruction-section">
                <summary>Batch orders</summary>
                <ul>
                  <li>Start batch to collect orders for one character. After adding an order, the next draft keeps the client and suggests the day after the latest completion in the batch. You can change both.</li>
                  <li>Save or cancel an edit to return to your unfinished order. Overlapping dates prompt you to change dates or Add anyway for that order.</li>
                  <li>Copy Discord batch combines summaries. Sheet rows copies one row per order using the current column layout; headers are optional.</li>
                  <li>The batch and current draft stay in this browser until Clear batch. Clearing browser data also removes them.</li>
                </ul>
              </details>
              <details className="instruction-section">
                <summary>Characters and backups</summary>
                <ul>
                  <li>Save keeps name, level, proficiency, and sheet templates in this browser. A new name creates a save;
                    a matching name overwrites after confirmation. Item and crafting fields are not saved.</li>
                  <li>Load restores a character. Delete removes its save after confirmation.</li>
                  <li>Export backs up all saved characters. Import restores them and asks before replacing matching names.
                    Clearing browser data can erase saves, so keep an exported backup.</li>
                </ul>
              </details>
              <details className="instruction-section">
                <summary>Items, upgrades, and materials</summary>
                <ul>
                  <li><strong>Items:</strong> Search the database or enter a custom item. Consumables and ammunition allow batches.</li>
                  <li><strong>Upgrade:</strong> Choose a recognized permanent target item, enable Upgrade, and select the version
                    you own. Craft the price difference using the target's level and DC. Cost Mod applies afterward.</li>
                  <li><strong>Transfer rune:</strong> Choose a rune and transfer it to an item or runestone. The transfer costs
                    10% of the rune price; a new runestone adds its listed 3 gp price.</li>
                  <li><strong>Magic weapon/armor:</strong> Choose an eligible base item and a fundamental-rune preset.
                    Its price includes the base item; level and automatic DC update. These presets cannot be combined with precious material.</li>
                  <li><strong>Precious material:</strong> Choose an eligible nonmagical weapon, armor, or shield, then material and grade.
                    Price, level, rarity, and automatic DC update. Named magical items cannot be customized.</li>
                  <li>For custom equipment, use Category <code>weapon</code>, <code>armor</code>, or <code>shield</code>.
                    Enter normal Bulk; armor pricing accounts for carried Bulk. Shields use their pricing group, not Bulk.</li>
                  <li>The material amount in parentheses is included in the price, not added to it. Cost Mod and downtime
                    do not reduce that minimum. Uncheck customization to restore the base item. Build legality is left to your group.</li>
                </ul>
              </details>
              <details className="instruction-section">
                <summary>Costs, formulas, and downtime</summary>
                <ul>
                  <li><strong>Formula:</strong> Owning or buying one uses 1 setup day. Work extra day uses 2 setup days;
                    buying also adds the formula price.</li>
                  <li><strong>Cost Mod:</strong> Adjust each item's price before quantity and downtime.
                    <code> 5</code> adds 5 gp; <code>-25+10</code> subtracts 15 gp;
                    <code>(50-25+10)</code> adds 35 gp. Use +, -, *, /, decimals, and parentheses.
                    Multiplication and division happen first.</li>
                  <li>Alternatively, use one percentage: <code>-20%</code> discounts 20%; <code>50%</code> or
                    <code>+50%</code> adds 50%. Percentages cannot be mixed with arithmetic.</li>
                  <li><strong>Additional days:</strong> Successful work reduces the whole order's cost, up to the half-price cap.
                    The live estimate shows current cost and total additional days needed for minimum cost.</li>
                  <li><strong>+ Crafting fee:</strong> Leave Fee blank to charge the actual downtime savings, or enter your own
                    amount, including zero. The fee applies once per order. Cost is your expense; Total charged adds the fee.
                    Failed attempts have no automatic fee.</li>
                  <li><strong>Failure:</strong> Only setup days are spent. Materials are recoverable; critical failure loses
                    10% of the initial half-price supply. A purchased formula remains an expense.</li>
                </ul>
              </details>
              <details className="instruction-section">
                <summary>Rolls and clients</summary>
                <ul>
                  <li>Enter the total Crafting check or enable Assurance. Nat 20 or Nat 1 shifts the result one degree;
                    leave Nat blank for other rolls. Assurance has no natural roll.</li>
                  <li><strong>Client:</strong> Enter a name for the sheet and an optional Discord user ID for a mention in
                    the summary. If both are blank, the sheet uses None.</li>
                  <li><strong>Discord roll link:</strong> Paste a Discord message link to make Result clickable when the
                    summary is pasted into Discord. Leave it blank to omit the link.</li>
                </ul>
              </details>
              <details className="instruction-section">
                <summary>Sheet output and templates</summary>
                <ul>
                  <li>Generate first, then choose Sheet row. Copy sheet row pastes values into an existing sheet;
                    Copy with headers also includes column names. Paste into the first destination cell in Excel or Google Sheets.</li>
                  <li><strong>Edit columns:</strong> Show/hide values, rename headers, and move columns with the arrows.
                    Add blank column creates an empty cell; move it into place or remove it with ×.
                    Reset restores the original column arrangement.</li>
                  <li>Discord roll link, Cost (after reduction), Crafting fee, and Total charged start hidden.
                    Money columns contain numbers without gp; fee and total charged are blank when the fee is off.
                    Negative changes a selected numeric value's sign in the sheet only.</li>
                  <li><strong>Templates:</strong> Each character can keep up to 10. New copies the current arrangement;
                    enter a name and use Save to create and store it. Save also stores edits to the selected template.
                    Save the character first. Switching warns before discarding unsaved edits; Default cannot be deleted.</li>
                  <li>Character backups include all templates. Export layout downloads the current layout alone;
                    Import layout previews one for you to review and Save. Older single-layout saves become Default.</li>
                </ul>
              </details>
            </div>
          )}
        </div>
        </div>
        <section className="crafting-entry-pane" aria-label="Crafting form">
        <form
          className="form-card"
          onChangeCapture={() => { if (pendingBatchOrder) setPendingBatchOrder(null); }}
          onSubmit={e => {
            e.preventDefault();
            handleGenerate();
          }}
          autoComplete="off"
        >
          <fieldset className="form-section">
            <legend>Character</legend>
          {/* Character name */}
          <label>
            Name
            <input
              type="text"
              value={character}
              readOnly={batchActive && batchOrders.length > 0}
              onChange={e => setCharacter(e.target.value)}
              placeholder="Bob the Barbarian"
            />
          </label>

          <CharacterSaves name={character} level={characterLevel} proficiency={proficiency} sheetLayout={sheetLayout}
            loadDisabled={batchActive && batchOrders.length > 0}
            sheetTemplates={sheetTemplates} activeSheetTemplate={activeSheetTemplate}
            onSave={profile => { setSheetTemplates(profile.sheetTemplates!); setLayoutNotice(""); }}
            onLoad={profile => {
              setCharacter(profile.name); setCharacterLevel(String(profile.level)); setProficiency(profile.proficiency);
              const templates = profile.sheetTemplates ?? [
                { name: "Default", layout: profile.sheetLayout ?? defaultSheetLayout() },
              ];
              const active = profile.activeSheetTemplate ?? "Default";
              setSheetTemplates(templates);
              setActiveSheetTemplate(active);
              setSheetLayout(templates.find(template => template.name === active)!.layout);
              setLayoutNotice("");
            }} />

          {/* Character level and proficiency, same line */}
          <div className="form-row">
            <label>
              Level
              <input
                type="number"
                min={1}
                value={characterLevel}
                readOnly={batchActive && batchOrders.length > 0}
                onChange={e => setCharacterLevel(e.target.value)}
                placeholder="1"
              />
            </label>
            <label>
              Proficiency Rank
              <select
                value={proficiency}
                disabled={batchActive && batchOrders.length > 0}
                onChange={e => setProficiency(e.target.value as Proficiency)}
              >
                <option value="trained">Trained</option>
                <option value="expert">Expert</option>
                <option value="master">Master</option>
                <option value="legendary">Legendary</option>
              </select>
            </label>
          </div>

          <div className="batch-toolbar">
            {batchActive ? <>
              <button type="button" onClick={clearBatch}>Clear batch</button>
              <span>Batch: {batchOrders.length} {batchOrders.length === 1 ? "order" : "orders"}</span>
            </> : <button type="button" onClick={() => {
              setBatchActive(true); setBatchNotice(""); setOutput(""); setSheetRow("");
            }}>Start batch</button>}
          </div>
          {batchNotice && <p className="batch-notice" role="status">{batchNotice}</p>}
          </fieldset>
          <fieldset className="form-section">
            <legend>Item</legend>
          {/* Item name and level, same line */}
          <div className="form-row">
            <label style={{ position: "relative" }}>
              Name
              <input id="item-name"
                type="text"
                value={itemName}
                onChange={e => handleItemNameChange(e.target.value)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 100)}
                onFocus={() => {
                  if (itemSuggestions.length > 0) setShowSuggestions(true);
                }}
                onKeyDown={handleItemNameKeyDown}
                autoComplete="off"
              />
              {showSuggestions && (
                <ul className="autocomplete-suggestions" ref={suggestionsRef}>
                  {itemSuggestions.map((item, i) => (
                    <li
                      key={item.name}
                      onMouseDown={() => handleSuggestionClick(item)}
                      className={activeSuggestionIndex === i ? "active" : ""}
                      style={{
                        padding: "0.25rem 0.5rem",
                        cursor: "pointer",
                        background:
                          activeSuggestionIndex === i ? "#444" : undefined,
                        color:
                          activeSuggestionIndex === i ? "#fff" : undefined,
                      }}
                    >
                      {item.name}
                    </li>
                  ))}
                </ul>
              )}
            </label>
			<label>
			  Level
			<input
			  type="number"
			  min={0}
			  max={25}
			  value={effectiveLevel}
              readOnly={customized}
			  onChange={e => {
				const inputValue = e.target.value;
				// Allow empty/clearing, clamp between 0-25 otherwise
				if (inputValue === '') {
				  setItemLevel('');
				} else {
				  const val = Math.max(0, Math.min(Number(inputValue), 25));
				  setItemLevel(String(val));
				}
			  }}
			  onBlur={() => {
				// On blur, ensure we have a valid number >= 0
				if (itemLevel === '' || Number(itemLevel) < 0) {
				  setItemLevel('0');
				}
			  }}
			  placeholder="0"		
			/>
			</label>
          </div>

          {(upgradeOptions.length > 0 || matchedItem?.isRune) && <div className="rune-options-row">
            <div>
              {upgradeOptions.length > 0 && <label>
                <input type="checkbox" checked={upgradeEnabled}
                  onChange={e => { setUseUpgrade(e.target.checked); setRuneTransfer(""); setUpgradeChoice(0); }} />
                Upgrade <PopoverHelp>Choose the version you own; craft the price difference.</PopoverHelp>
              </label>}
              {upgradeEnabled && upgradeCost !== null &&
                <span className="upgrade-price">Upgrade crafting price: {upgradeCost.toLocaleString()} gp</span>}
            </div>
            {matchedItem?.isRune && <label className="rune-transfer-select">Transfer
              <select aria-label="Rune transfer destination" value={upgradeEnabled ? "" : runeTransfer}
                disabled={upgradeEnabled}
                onChange={e => { setRuneTransfer(e.target.value as "" | "item" | "runestone"); setUseUpgrade(false); }}>
                <option value="">No transfer</option>
                <option value="item">To {matchedItem.runeTarget}</option>
                <option value="runestone">To runestone</option>
              </select>
            </label>}
          </div>}

          {(magicKind || showMaterialOption) && <div className="item-options-row">
          {magicKind && <label>
            <input type="checkbox" checked={magicEnabled}
              onChange={e => {
                setUseMagic(e.target.checked);
                setUseUpgrade(false);
                if (e.target.checked) { setUseMaterial(false); setMagicIndex(0); }
              }} />
            Magic {magicKind}{" "}
            <PopoverHelp>
              Choose a magic enhancement. Its listed price, level, and DC replace the base values.
            </PopoverHelp>
          </label>}
          {showMaterialOption && <label>
            <input type="checkbox" checked={materialEnabled} disabled={!kind}
              onChange={e => {
                setUseMaterial(e.target.checked);
                if (e.target.checked) setUseUpgrade(false);
                if (e.target.checked) setUseMagic(false);
                if (e.target.checked && kind) {
                  const initial = findMaterial(kind, matchedItem?.materialType ?? "silver", matchedItem?.materialGrade ?? "low")
                    ?? materialRows.find(row => row.kind === kind)!;
                  setSelectedMaterial(initial.material);
                  setSelectedGrade(initial.grade);
                }
              }} />
            Precious Mats.{" "}
            <PopoverHelp>
              Choose a material and grade to update cost, level, rarity, and DC.
            </PopoverHelp>
          </label>}
          </div>}
          {upgradeEnabled && <div className="form-row">
            <select aria-label="Version to upgrade from" value={upgradeChoice}
              onChange={e => setUpgradeChoice(Number(e.target.value))}>
              {upgradeOptions.map((option, index) =>
                <option key={option.name} value={index}>{option.name} - saves {option.cost.toLocaleString()} gp</option>)}
            </select>
          </div>}
          {magicEnabled && <div className="form-row">
            <label>Magic enhancement
              <select value={magicIndex} onChange={e => { setMagicIndex(Number(e.target.value)); setUseUpgrade(false); }}>
                {magicOptions.map((option, index) => <option key={option.label} value={index}>
                  {option.label} — {option.price.toLocaleString()} gp
                </option>)}
              </select>
            </label>
          </div>}
          {materialEnabled && (
            <div className="form-row">
              <label>Material
                <select value={selectedMaterial} onChange={e => {
                  setSelectedMaterial(e.target.value);
                  const grades = materialRows.filter(row => row.kind === kind && row.material === e.target.value);
                  setSelectedGrade(grades.some(row => row.grade === selectedGrade) ? selectedGrade : grades[0].grade);
                }}>
                  {availableMaterials.map(material => <option key={material} value={material}>{materialLabel(material)}</option>)}
                </select>
              </label>
              <label>Grade
                <select value={selectedGrade} onChange={e => setSelectedGrade(e.target.value)}>
                  {availableGrades.map(row => <option key={row.grade} value={row.grade}>{gradeLabels[row.grade]}</option>)}
                </select>
              </label>
            </div>
          )}

          {/* Rarity, category, and bulk, same line */}
          <div className="form-row">
            <label style={{ position: "relative" }}>
              Rarity
              <input
                type="text"
                value={effectiveRarity}
                readOnly={customized}
                onChange={e => handleRarityChange(e.target.value)}
                onFocus={e => {
                  if (customized) return;
                  const suggestions = getRaritySuggestions(e.target.value);
                  setRaritySuggestions(suggestions);
                  setShowRaritySuggestions(true);
                }}
                onBlur={handleRarityBlur}
                autoComplete="off"
              />
              {showRaritySuggestions && (
                <ul className="autocomplete-suggestions" ref={rarityRef}>
                  {raritySuggestions.map(rarity => (
                    <li
                      key={rarity}
                      onMouseDown={() => handleRaritySuggestionClick(rarity)}
                      style={{
                        padding: "0.25rem 0.5rem",
                        cursor: "pointer",
                        textTransform: "capitalize",
                      }}
                    >
                      {rarity.charAt(0).toUpperCase() + rarity.slice(1)}
                    </li>
                  ))}
                </ul>
              )}
            </label>
            <label>
              Category
              <input
                type="text"
                value={itemCategory}
                onChange={e => {
                  setItemCategory(e.target.value);
                  if (!matchedItem) { setUseMaterial(false); setUseMagic(false); }
                }}
              />
            </label>
            <label>
              Bulk
              <input
                type="text"
                value={itemBulk}
                onChange={e => setItemBulk(e.target.value)}
              />
            </label>
          </div>

          {/* Item Cost (per item), Cost Modifier, Qty */}
          <div className="form-row">
            <label>
              <span className="field-heading">{ammunitionPackSize > 1 ? `Cost / ${ammunitionPackSize}` : "Cost"} {" "}
			  <PopoverHelp>
				{ammunitionPackSize > 1 ? "Base cost in gold pieces, per pack." : "Base cost in gold pieces, per item."}
			  </PopoverHelp>
              </span>
              <input
                type="number"
                min={0}
                step={0.01}
                value={effectiveCost}
                readOnly={customized}
                onChange={e => setItemCost(e.target.value)}
                placeholder="0"		
              />
            </label>
			<label>
			  <span className="field-heading">Cost Mod{" "}
			  <PopoverHelp>
				Adjust each {ammunitionPackSize > 1 ? "pack's" : "item's"} cost. Try -25+10 or -20%. Details are in Instructions.
			  </PopoverHelp>
              </span>
              <input
                type="text"
                value={costModifier}
                onChange={e => setCostModifier(e.target.value)}
                placeholder="-20% or -25+10"
              />
            </label>
            <label>
              {ammunitionPackSize > 1 ? "Packs" : "Qty"}
              <input
                type="number"
                min={1}
                max={maxBatch}
                value={quantity}
                onChange={e =>
                  setQuantity(Math.max(1, Math.min(Number(e.target.value), maxBatch)))
                }
              />
            </label>
          </div>

          {/* Formula Checkbox and Options */}
          <label className="formula-checkbox">
            <input
              type="checkbox"
              checked={hasFormula}
              onChange={e => {
                setHasFormula(e.target.checked);
                setFormulaOption(e.target.checked ? "" : "work");
              }}
            />
            I own the formula
          </label>
          {!hasFormula && (
            <div>
              <label>
                <input
                  type="radio"
                  name="formulaOption"
                  value="buy"
                  checked={formulaOption === "buy"}
                  onChange={() => setFormulaOption("buy")}
                />
                Buy formula (add price to cost)
              </label>
              <label>
                <input
                  type="radio"
                  name="formulaOption"
                  value="work"
                  checked={formulaOption === "work"}
                  onChange={() => setFormulaOption("work")}
                />
                Work extra day (add 1 setup day)
              </label>
            </div>
          )}

          </fieldset>
          <fieldset className="form-section">
            <legend>Crafting</legend>
          <div className="form-row client-row">
            <label>Client name <PopoverHelp>Leave both client fields empty for none.</PopoverHelp>
              <input type="text" value={clientName} onChange={e => setClientName(e.target.value)}
                placeholder="Name" />
            </label>
            <label>Discord ID
              <input type="text" inputMode="numeric" value={clientDiscordId}
                onChange={e => setClientDiscordId(e.target.value)} placeholder="User ID" />
            </label>
          </div>
          {/* Start Date, Setup Days, Add'l Downtime Days on same line */}
          <div className="form-row crafting-columns">
            <label>
              Start Date
              <input
                type="date"
                id="craft-start-date"
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
              />
            </label>
            <label>
              Setup
              <input
                type="number"
                value={craftingInput.setupDays}
                readOnly
              />
            </label>
            <label>
              Add'l Days
              <input
                type="number"
                min={0}
                value={additionalDays}
                onChange={e => setAdditionalDays(e.target.value)}
                placeholder="0"				
              />
            </label>
          </div>

          {/* Crafting check values */}
          <div className="form-row crafting-columns">
            <label>
              Crafting DC
              <input
                type="number"
                min={0}
                value={craftingDC === "" ? autoDC : craftingDC}
                onChange={e => setCraftingDC(e.target.value)}
                placeholder="0"		
              />
            </label>
            <label>
              DC Adj.
              <input
                type="number"
                aria-label="Custom DC Adjustment"
                value={dcAdjustment}
                onChange={e => setDcAdjustment(e.target.value)}
                placeholder="0"		
              />
            </label>
            <label>
              Roll
              <input
                type="number"
                aria-label="Crafting Roll Value"
                min={0}
                value={
                  useAssurance
                    ? 10 + getProficiencyBonus(Number(characterLevel), proficiency)
                    : craftingRoll
                }
                onChange={e => setCraftingRoll(e.target.value)}
                placeholder="0"		
                disabled={useAssurance}
              />
            </label>
          </div>
          <div className="crafting-options-row">
            <label><input type="checkbox" checked={useAssurance}
              onChange={e => { setUseAssurance(e.target.checked); if (e.target.checked) setNaturalRoll(""); }} />
              Assurance
            </label>
            <label><input type="checkbox" checked={addCraftingFee}
              onChange={e => { setAddCraftingFee(e.target.checked); if (!e.target.checked) setFeeOverride(""); }} />
              Craft fee
            </label>
            <label className="natural-roll-control">Nat
              <select aria-label="Natural d20 roll" value={naturalRoll} disabled={useAssurance}
                onChange={e => setNaturalRoll(e.target.value as "" | "20" | "1")}>
                <option value="">—</option>
                <option value="20">20</option>
                <option value="1">1</option>
              </select>
            </label>
          </div>
          <label>Discord roll link <PopoverHelp>Paste a Discord message link. Leave blank to omit.</PopoverHelp>
            <input type="text" inputMode="url" value={discordRollLink}
              onChange={e => setDiscordRollLink(e.target.value)}
              placeholder="https://discord.com/channels/…" />
          </label>
          {minimumEstimate && <p className="minimum-cost-estimate">
            Current cost: {currentOrderCost} gp after {craftingInput.additionalDays} additional {craftingInput.additionalDays === 1 ? "day" : "days"}
            <br />
            Minimum cost: {minimumEstimate.cost} gp - {minimumEstimate.days} additional {minimumEstimate.days === 1 ? "day" : "days"}
          </p>}
          {addCraftingFee && <div className="form-row"><label>Fee (gp)
              <input type="number" min="0" step="any" value={feeOverride}
                placeholder={String(automaticFee)} aria-label="Crafting fee in gp"
                onChange={e => setFeeOverride(e.target.value)} />
            </label></div>}
          </fieldset>
          <button type="submit">{batchActive ? editingBatchId ? "Save order changes" : "Add to batch" : "Generate Summary"}</button>
          {editingBatchId && <button type="button" className="batch-cancel" onClick={cancelBatchEdit}>Cancel edit</button>}
        </form>
        </section>

        <section className="crafting-results-pane" aria-label="Crafting results">
        {!batchActive && !displayedOutput && (
          <p className="workspace-empty">Generate a summary to see your results here.</p>
        )}
        {batchActive && <section className="batch-card" aria-label="Batch orders">
          <fieldset className="form-section batch-orders">
          <legend>{editingBatchId ? "Batch orders — editing" : "Batch orders"}</legend>
          {!batchOrders.length && <p>Use Add to batch on the crafting form. This batch and draft stay in this browser until cleared.</p>}
          {pendingBatchOrder && <div className="batch-conflict" role="alert">
            <p>This order overlaps:</p>
            <ul>{pendingConflicts.map(order => <li key={order.id}>{order.input.itemName}: {order.input.startDate} to {orderEndDate(order.input)}</li>)}</ul>
            <div className="batch-actions">
              <button type="button" onClick={() => { setPendingBatchOrder(null); document.getElementById("craft-start-date")?.focus(); }}>Edit dates</button>
              <button type="button" onClick={() => acceptBatchOrder(pendingBatchOrder, true)}>Add anyway</button>
            </div>
          </div>}
          <ol>{batchOrders.map((order, index) => {
            const conflicts = orderConflicts(order, batchOrders);
            return <li key={order.id} className={editingBatchId === order.id ? "batch-order editing" : "batch-order"}>
              <strong>{index + 1}. {order.input.quantity} × {order.input.itemName}</strong>
              <span>{order.input.clientName || (order.input.clientDiscordId ? `Discord ID ${order.input.clientDiscordId}` : "No client")}</span>
              <span>{order.input.startDate} to {orderEndDate(order.input)}</span>
              {conflicts.length > 0 && <span className="batch-overlap">{order.overlapAllowed ? "Overlap allowed" : "Overlaps an allowed order"}</span>}
              <div className="batch-actions">
                <button type="button" onClick={() => editBatchOrder(order)}>Edit</button>
                <button type="button" onClick={() => {
                  if (!window.confirm(`Remove ${order.input.itemName} from this batch?`)) return;
                  setBatchOrders(current => current.filter(existing => existing.id !== order.id));
                  if (editingBatchId === order.id) cancelBatchEdit();
                  setPendingBatchOrder(null);
                }}>Remove</button>
              </div>
            </li>;
          })}</ol>
          </fieldset>
        </section>}

        {modifierNotice && (
          <div className="copied-toast" role="alert" style={{ width: "min(24rem, 80vw)", boxSizing: "border-box", overflowWrap: "anywhere" }}>
            {modifierNotice}
          </div>
        )}
        {copyNotice && !modifierNotice && (
          <div className="copied-toast">
            {copyNotice}
          </div>
        )}

        {displayedOutput && (
          <div className="output-section">
            <div className="output-controls">
              <button type="button" aria-pressed={outputMode === "summary"}
                onClick={() => setOutputMode("summary")}>Summary</button>
              <button type="button" aria-pressed={outputMode === "sheet"}
                onClick={() => setOutputMode("sheet")}>{batchActive ? "Sheet rows" : "Sheet row"}</button>
              {outputMode === "summary" && <button type="button" onClick={copySelectedOutput}>
                {batchActive ? "Copy Discord batch" : "Copy summary"}
              </button>}
            </div>
            {outputMode === "summary" ? <pre className="output-pre">{displayedOutput}</pre> : <>
              <div className="sheet-template-row">
                <label>Sheet template
                  <select value={activeSheetTemplate} onChange={e => selectSheetTemplate(e.target.value)}>
                    {sheetTemplates.map(template => <option key={template.name} value={template.name}>{template.name}</option>)}
                  </select>
                </label>
                <button type="button" onClick={() => { setCreatingSheetTemplate(true); setLayoutNotice(""); }}>New</button>
                <button type="button" disabled={activeSheetTemplate === "Default"} onClick={deleteSheetTemplate}>Delete</button>
              </div>
              {creatingSheetTemplate && <div className="sheet-template-new">
                <label>New template name
                  <input type="text" maxLength={50} value={newSheetTemplateName}
                    onChange={e => setNewSheetTemplateName(e.target.value)} placeholder="e.g. Living World" />
                </label>
                <button type="button" onClick={() => { setCreatingSheetTemplate(false); setNewSheetTemplateName(""); }}>Cancel</button>
              </div>}
              <div className="sheet-layout-actions">
                <button type="button" aria-expanded={editingSheetLayout}
                  onClick={() => setEditingSheetLayout(value => !value)}>
                  {editingSheetLayout ? "Done editing" : "Edit columns"}
                </button>
                {(editingSheetLayout || creatingSheetTemplate) &&
                  <button type="button" onClick={saveSheetLayout}>Save</button>}
                {editingSheetLayout && <>
                  <button type="button" onClick={() => { setSheetLayout(defaultSheetLayout()); setLayoutNotice(""); }}>Reset</button>
                  <button type="button" onClick={addBlankColumn}>Add blank column</button>
                </>}
                <button type="button" onClick={copySelectedOutput}>{batchActive ? "Copy sheet batch" : "Copy sheet row"}</button>
                <button type="button" onClick={copySheetWithHeaders}>Copy with headers</button>
                {editingSheetLayout && <>
                  <button type="button" onClick={exportSheetLayout}>Export layout</button>
                  <button type="button" onClick={() => layoutInput.current?.click()}>Import layout</button>
                  <input ref={layoutInput} type="file" accept=".json,application/json" hidden
                    onChange={e => void importSheetLayout(e.target.files?.[0])} />
                </>}
              </div>
              {layoutNotice && <p className="sheet-layout-notice" role="status">{layoutNotice}</p>}
              {editingSheetLayout && <div className="sheet-layout-editor" aria-label="Edit sheet columns">
                {sheetLayout.map((column, index) => <div className="sheet-layout-column" key={column.id}>
                  <div className="sheet-layout-flags">
                    <label className="sheet-layout-toggle">
                      <input type="checkbox" checked={column.enabled}
                        disabled={column.enabled && sheetLayout.filter(c => c.enabled).length === 1}
                        onChange={e => updateSheetColumn(column.id, { enabled: e.target.checked })} />
                      Show
                    </label>
                    {isNumericSheetColumn(column.id) && <label className="sheet-layout-toggle">
                      <input type="checkbox" checked={!!column.negative}
                        onChange={e => updateSheetColumn(column.id, { negative: e.target.checked })} />
                      Negative
                    </label>}
                  </div>
                  {typeof column.id === "string"
                    ? <span className="sheet-layout-blank">Blank column (empty cell)</span>
                    : <label className="sheet-layout-name">Header
                        <input type="text" maxLength={60} value={column.label}
                          onChange={e => updateSheetColumn(column.id, { label: e.target.value })} />
                      </label>}
                  <div className="sheet-layout-move">
                    <button type="button" disabled={index === 0} aria-label={`Move ${column.label || "blank column"} up`}
                      onClick={() => moveSheetColumn(index, -1)}>↑</button>
                    <button type="button" disabled={index === sheetLayout.length - 1} aria-label={`Move ${column.label || "blank column"} down`}
                      onClick={() => moveSheetColumn(index, 1)}>↓</button>
                    {typeof column.id === "string" && <button type="button" aria-label="Remove blank column"
                      onClick={() => removeBlankColumn(column.id as string)}>×</button>}
                  </div>
                </div>)}
              </div>}
              {batchActive ? batchSheetPreview.map((row, orderIndex) => <div className="sheet-preview" key={batchOrders[orderIndex].id} aria-label={`Sheet order ${orderIndex + 1} preview`}>
                <strong className="batch-preview-title">Order {orderIndex + 1}</strong>
                {sheetLayout.filter(column => column.enabled).map((column, columnIndex) => <div className="sheet-preview-pair" key={column.id}>
                  <span className="sheet-preview-label">{column.label || "Blank column"}</span>
                  <span className="sheet-preview-value">{row.split("\t")[columnIndex]}</span>
                </div>)}
              </div>) : <div className="sheet-preview" aria-label="Sheet row preview">
                {sheetLayout.filter(column => column.enabled).map((column, index) =>
                  <div className="sheet-preview-pair" key={column.id}>
                    <span className="sheet-preview-label">{column.label || "Blank column"}</span>
                    <span className="sheet-preview-value">{sheetPreviewCells[index]}</span>
                  </div>)}
              </div>}
            </>}
          </div>
        )}

          <footer className="footer">
          <a
            href="https://github.com/tuhs1985/pf2e-crafting"
            target="_blank"
            rel="noopener noreferrer"
          >
            View on GitHub / Report Issues
          </a>
			          
          <p className="paizo-notice">
            This website uses trademarks and/or copyrights owned by Paizo Inc., used under Paizo's Community Use Policy (paizo.com/licenses/communityuse). 
            We are expressly prohibited from charging you to use or access this content. This website is not published, endorsed, or specifically approved by Paizo. 
            For more information about Paizo Inc. and Paizo products, visit{' '}
            <a 
              href="https://paizo.com/" 
              target="_blank"
              rel="noopener noreferrer"
            >
              paizo.com
            </a>.
          </p>
          </footer>
        </section>
        </div>
      </div>
    </div>
  );
}
