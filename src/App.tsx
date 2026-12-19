import { WorkspaceHeader, WorkspaceFooter } from "./components/Workspace";
import CharacterSection from "./components/CharacterSection";
import ItemSection from "./components/ItemSection";
import CraftingSection from "./components/CraftingSection";
import BatchOrders from "./components/BatchOrders";
import OutputSection from "./components/OutputSection";
import { useOrderSession } from "./hooks/useOrderSession";
import { useOutput } from "./hooks/useOutput";
import { useSheetTemplates } from "./hooks/useSheetTemplates";
import { useTimedNotice } from "./hooks/useNotice";
import { resolveItem } from "./utils/resolveItem";
import { resolveCrafting, getOrderError } from "./utils/resolveCrafting";
import "./App.css";

export default function App() {
  const output = useOutput();
  const { orderForm, updateOrder, restoredCharacter, batch } = useOrderSession(output.reset);
  const sheets = useSheetTemplates(orderForm.character, restoredCharacter);
  const [error, showError] = useTimedNotice(5000);
  const item = resolveItem(orderForm);
  const crafting = resolveCrafting(orderForm, item);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = getOrderError(orderForm, item);
    showError(message);
    if (message) {
      output.clearNotice();
      return;
    }
    if (batch.active) batch.submit(crafting.craftingInput);
    else output.generate(crafting.craftingInput, crafting.resultType);
  }

  return (
    <div className="app-container">
      <div className="inner-container">
        <div className="crafting-workspace">
          <WorkspaceHeader />
          <section className="crafting-entry-pane" aria-label="Crafting form">
            <form className="form-card" onChangeCapture={batch.dismissOverlap} onSubmit={handleSubmit} autoComplete="off">
              <CharacterSection
                fields={orderForm} onChange={updateOrder}
                sheetLayout={sheets.sheetLayout} sheetTemplates={sheets.sheetTemplates}
                activeSheetTemplate={sheets.activeSheetTemplate}
                onSave={sheets.savedProfile} onLoad={sheets.loadProfile}
                batchActive={batch.active} orderCount={batch.orders.length} batchNotice={batch.notice}
                startBatch={batch.start} clearBatch={batch.clear}
              />
              <ItemSection fields={orderForm} item={item} onChange={updateOrder} />
              <CraftingSection fields={orderForm} crafting={crafting} onChange={updateOrder} />
              <button type="submit">
                {batch.active ? batch.editingId ? "Save order changes" : "Add to batch" : "Generate Summary"}
              </button>
              {batch.editingId && <button type="button" className="batch-cancel" onClick={batch.cancelEdit}>Cancel edit</button>}
            </form>
          </section>

          <section className="crafting-results-pane" aria-label="Crafting results">
            {!batch.active && !output.snapshot.summary && (
              <p className="workspace-empty">Generate a summary to see your results here.</p>
            )}
            {batch.active && <BatchOrders batch={batch} />}
            {error && (
              <div className="copied-toast" role="alert"
                style={{ width: "min(24rem, 80vw)", boxSizing: "border-box", overflowWrap: "anywhere" }}>
                {error}
              </div>
            )}
            {output.copyNotice && !error && <div className="copied-toast">{output.copyNotice}</div>}
            <OutputSection output={output} sheets={sheets} batch={batch} />
            <WorkspaceFooter />
          </section>
        </div>
      </div>
    </div>
  );
}
