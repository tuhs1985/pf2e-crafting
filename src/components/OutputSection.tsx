import { useMemo } from "react";
import type { Output } from "../hooks/useOutput";
import type { BatchControls } from "../hooks/useOrderSession";
import type { SheetTemplates } from "../hooks/useSheetTemplates";
import { batchSnapshots } from "../utils/batchOrders";
import { renderSheet } from "../utils/outputFields";
import { renderSummary } from "../utils/summaryLayout";

interface Props {
  batch: Pick<BatchControls, "active" | "orders" | "setNotice">;
  output: Output;
  sheets: SheetTemplates;
}

export default function OutputSection({ batch, output, sheets }: Props) {
  const { active, orders } = batch;
  const { snapshot, mode, setMode, copy } = output;
  const { sheet, summary: summaryTemplates } = sheets;
  const snapshots = useMemo(()=>active ? batchSnapshots(orders) : snapshot ? [snapshot] : [],[active,orders,snapshot]);
  const summaries = snapshots.map(order=>renderSummary(order,summaryTemplates.layout));
  const summary = active ? summaries.map(text=>text.trim() || "(No matching lines)").join("\n\n") : summaries[0];
  const sheetText = (headers=false)=>snapshots.map((order,i)=>renderSheet(order,sheet.layout,headers && !i)).join("\n");
  if (!snapshots.length) return null;
  const columns = sheet.layout.filter(column => column.enabled);
  const templates = mode==="sheet" ? sheet : summaryTemplates;
  function copySelectedOutput(headers=false) {
    const text = mode==="summary" ? summary : sheetText(headers);
    void copy(text, mode==="summary" ? active ? "Discord batch copied!" : "Summary copied to clipboard!" :
      active ? "Sheet batch copied!" : "Sheet row copied to clipboard!")
      .catch(()=>batch.setNotice("Could not copy. Select the preview and copy manually."));
  }

  return (
    <div className="output-section">
      <div className="sheet-template-row">
        <label>{templates.title} template
          <select value={templates.temporary ? "" : templates.collection.active} onChange={e=>templates.select(e.target.value,true)}>
            {templates.temporary && <option value="" disabled>{templates.temporary.label}</option>}
            {templates.collection.templates.map(t=><option key={t.name}>{t.name}</option>)}
          </select>
        </label>
        <button type="button" onClick={()=>sheets.setTab(mode)}>{mode==="sheet"?"Edit columns":"Edit summary"}</button>
      </div>
      {!sheets.tab && templates.notice && <p role="status">{templates.notice}</p>}
      <div className="output-controls">
        <button type="button" aria-pressed={mode === "summary"}
          onClick={() => setMode("summary")}>Summary</button>
        <button type="button" aria-pressed={mode === "sheet"}
          onClick={() => setMode("sheet")}>{active ? "Sheet rows" : "Sheet row"}</button>
        {mode === "summary" && <button type="button" disabled={!summary.trim()} onClick={() => copySelectedOutput()}>
          {active ? "Copy Discord batch" : "Copy summary"}
        </button>}
      </div>
      {mode === "summary" ? <pre className="output-pre">{summary.trim() ? summary : "No matching lines. Choose another layout."}</pre> : <>
        <div className="sheet-layout-actions">
          <button type="button" onClick={()=>copySelectedOutput()}>{active?"Copy sheet batch":"Copy sheet row"}</button>
          <button type="button" onClick={()=>copySelectedOutput(true)}>Copy with headers</button>
        </div>
        {sheetText().split("\n").map((row, index) => {
          const cells = row.split("\t");
          return <div className="sheet-preview" key={active ? orders[index].id : "single"}
            aria-label={active ? `Sheet order ${index + 1} preview` : "Sheet row preview"}>
            {active && <strong className="batch-preview-title">Order {index + 1}</strong>}
            {columns.map((column, cell) => <div className="sheet-preview-pair" key={column.id}>
              <span className="sheet-preview-label">{column.label || "Blank column"}</span>
              <span className="sheet-preview-value">{cells[cell]}</span>
            </div>)}
          </div>;
        })}
      </>}
    </div>
  );
}
