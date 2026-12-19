import { useState, useRef, useEffect } from "react";
import CharacterSection from "./components/CharacterSection";
import ItemSection from "./components/ItemSection";
import CraftingSection from "./components/CraftingSection";
import BatchOrders from "./components/BatchOrders";
import { useOrderSession } from "./hooks/useOrderSession";
import { resolveItem } from "./utils/resolveItem";
import { resolveCrafting, getOrderError } from "./utils/resolveCrafting";
import { useOutput } from "./hooks/useOutput";
import { useSheetTemplates } from "./hooks/useSheetTemplates";
import OutputSection from "./components/OutputSection";
import "./App.css";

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
  const output = useOutput();
  const { orderForm, updateOrder, restoredCharacter, batch } = useOrderSession(output.reset);
  const sheets = useSheetTemplates(orderForm.character, restoredCharacter);
  const { active: batchActive, orders: batchOrders, editingId: editingBatchId } = batch;
  const [modifierNotice, setModifierNotice] = useState("");
  const modifierNoticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (modifierNoticeTimer.current !== null) clearTimeout(modifierNoticeTimer.current);
  }, []);
  const [showInstructions, setShowInstructions] = useState(false);

  // PWA standalone detection
  const isStandalone = useIsStandalone();

  const item = resolveItem(orderForm);
  const crafting = resolveCrafting(orderForm, item);
  const { craftingInput, resultType } = crafting;

  const handleGenerate = () => {
    if (modifierNoticeTimer.current !== null) clearTimeout(modifierNoticeTimer.current);
    const error = getOrderError(orderForm, item);
    if (error) {
      output.clearNotice();
      setModifierNotice(error);
      modifierNoticeTimer.current = setTimeout(() => setModifierNotice(""), 5000);
      return;
    }
    setModifierNotice("");
    if (batchActive) {
      batch.submit(craftingInput);
      return;
    }
    output.generate(craftingInput, resultType);
  };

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
            sheetLayout={sheets.sheetLayout} sheetTemplates={sheets.sheetTemplates}
            activeSheetTemplate={sheets.activeSheetTemplate}
            onSave={sheets.savedProfile} onLoad={sheets.loadProfile}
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
        {!batchActive && !output.snapshot.summary && (
          <p className="workspace-empty">Generate a summary to see your results here.</p>
        )}
        {batchActive && <BatchOrders batch={batch} />}

        {modifierNotice && (
          <div className="copied-toast" role="alert" style={{ width: "min(24rem, 80vw)", boxSizing: "border-box", overflowWrap: "anywhere" }}>
            {modifierNotice}
          </div>
        )}
        {output.copyNotice && !modifierNotice && (
          <div className="copied-toast">
            {output.copyNotice}
          </div>
        )}

        <OutputSection output={output} sheets={sheets} batch={batch} />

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
