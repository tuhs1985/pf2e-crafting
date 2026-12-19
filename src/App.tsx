import { useState, useRef, useEffect } from "react";
import CharacterSection from "./components/CharacterSection";
import ItemSection from "./components/ItemSection";
import CraftingSection from "./components/CraftingSection";
import BatchOrders from "./components/BatchOrders";
import { useOrderSession } from "./hooks/useOrderSession";
import { resolveItem } from "./utils/resolveItem";
import { resolveCrafting, getOrderError } from "./utils/resolveCrafting";
import { calculateEndDate, formatSummary } from "./utils/crafting";
import { formatSheetRow } from "./utils/sheetOutput";
import { defaultSheetLayout, formatLayoutRow, formatLayoutWithHeaders, parseSheetLayout,
  serializeSheetLayout, validateSheetLayout, isNumericSheetColumn, type SheetLayout } from "./utils/sheetLayout";
import { storageKey, profileKey, parseProfiles, serializeProfiles, validateSheetTemplates,
  type SheetTemplate } from "./utils/characterProfiles";
import "./App.css";
import { batchSummary, batchSheet } from "./utils/batchOrders";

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

export default function App() {
  const [output, setOutput] = useState("");
  const [sheetRow, setSheetRow] = useState("");
  const { orderForm, updateOrder, restoredCharacter, batch } = useOrderSession(() => {
    setOutput("");
    setSheetRow("");
  });
  const { character } = orderForm;
  const { active: batchActive, orders: batchOrders, editingId: editingBatchId } = batch;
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

  // PWA standalone detection
  const isStandalone = useIsStandalone();

  useEffect(() => {
    if (restoredCharacter !== undefined) {
      try {
        const saved = localStorage.getItem(storageKey);
        const profile = saved ? parseProfiles(saved).find(p => profileKey(p.name) === profileKey(restoredCharacter)) : undefined;
        if (profile) {
          const templates = profile.sheetTemplates ?? [{ name: "Default", layout: profile.sheetLayout ?? defaultSheetLayout() }];
          const active = profile.activeSheetTemplate ?? "Default";
          setSheetTemplates(templates); setActiveSheetTemplate(active);
          setSheetLayout(templates.find(template => template.name === active)!.layout);
        }
      } catch { /* The batch remains usable with the default sheet layout. */ }
    }
  }, [restoredCharacter]);

  const item = resolveItem(orderForm);
  const crafting = resolveCrafting(orderForm, item);
  const { craftingInput, resultType } = crafting;

  async function copyBatch(kind: "summary" | "sheet", headers = false) {
    try {
      await navigator.clipboard.writeText(kind === "summary" ? batchSummary(batchOrders) : batchSheet(batchOrders, sheetLayout, headers));
      setCopyNotice(kind === "summary" ? "Discord batch copied!" : "Sheet batch copied!");
      setTimeout(() => setCopyNotice(""), 2000);
    } catch { batch.setNotice("Could not copy. Select the batch preview and copy it manually."); }
  }
  const handleGenerate = () => {
    if (modifierNoticeTimer.current !== null) clearTimeout(modifierNoticeTimer.current);
    const error = getOrderError(orderForm, item);
    if (error) {
      setCopyNotice("");
      setModifierNotice(error);
      modifierNoticeTimer.current = setTimeout(() => setModifierNotice(""), 5000);
      return;
    }
    setModifierNotice("");
    if (batchActive) {
      batch.submit(craftingInput);
      return;
    }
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
          onChangeCapture={batch.dismissOverlap}
          onSubmit={e => {
            e.preventDefault();
            handleGenerate();
          }}
          autoComplete="off"
        >
          <CharacterSection
            fields={orderForm} onChange={updateOrder}
            sheetLayout={sheetLayout} sheetTemplates={sheetTemplates} activeSheetTemplate={activeSheetTemplate}
            onSave={profile => { setSheetTemplates(profile.sheetTemplates!); setLayoutNotice(""); }}
            onLoad={profile => {
              const templates = profile.sheetTemplates ?? [
                { name: "Default", layout: profile.sheetLayout ?? defaultSheetLayout() },
              ];
              const active = profile.activeSheetTemplate ?? "Default";
              setSheetTemplates(templates);
              setActiveSheetTemplate(active);
              setSheetLayout(templates.find(template => template.name === active)!.layout);
              setLayoutNotice("");
            }}
            batchActive={batchActive} orderCount={batchOrders.length} batchNotice={batch.notice}
            startBatch={batch.start} clearBatch={batch.clear}
          />
          <ItemSection fields={orderForm} item={item} onChange={updateOrder} />
          <CraftingSection fields={orderForm} crafting={crafting} onChange={updateOrder} />
          <button type="submit">{batchActive ? editingBatchId ? "Save order changes" : "Add to batch" : "Generate Summary"}</button>
          {editingBatchId && <button type="button" className="batch-cancel" onClick={batch.cancelEdit}>Cancel edit</button>}
        </form>
        </section>

        <section className="crafting-results-pane" aria-label="Crafting results">
        {!batchActive && !displayedOutput && (
          <p className="workspace-empty">Generate a summary to see your results here.</p>
        )}
        {batchActive && <BatchOrders batch={batch} />}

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
