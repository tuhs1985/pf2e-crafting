import { useMemo } from "react";
import type { Output } from "../hooks/useOutput";
import type { BatchControls } from "../hooks/useOrderSession";
import type { SheetTemplates } from "../hooks/useSheetTemplates";
import { batchSheet, batchSummary } from "../utils/batchOrders";
import { formatLayoutRow, formatLayoutWithHeaders } from "../utils/sheetLayout";
import SheetEditor from "./SheetEditor";

interface Props {
  batch: Pick<BatchControls, "active" | "orders" | "setNotice">;
  output: Output;
  sheets: SheetTemplates;
}

export default function OutputSection({ batch, output, sheets }: Props) {
  const { active, orders } = batch;
  const { snapshot, mode, setMode, copy } = output;
  const { sheetLayout } = sheets;
  const summary = useMemo(() => active ? batchSummary(orders) : snapshot.summary,
    [active, orders, snapshot.summary]);
  const sheet = useMemo(() => active ? batchSheet(orders, sheetLayout) : formatLayoutRow(snapshot.row, sheetLayout),
    [active, orders, sheetLayout, snapshot.row]);

  if (!summary) return null;
  const columns = sheetLayout.filter(column => column.enabled);

  function copySelectedOutput(headers = false) {
    if (active) {
      const text = mode === "summary" ? summary : headers ? batchSheet(orders, sheetLayout, true) : sheet;
      const message = mode === "summary" ? "Discord batch copied!" : "Sheet batch copied!";
      void copy(text, message).catch(() => batch.setNotice("Could not copy. Select the batch preview and copy it manually."));
    } else if (mode === "summary") {
      void copy(summary, "Summary copied to clipboard!");
    } else if (headers) {
      void copy(formatLayoutWithHeaders(snapshot.row, sheetLayout), "Sheet headers and row copied!");
    } else if (sheet) {
      void copy(sheet, "Sheet row copied to clipboard!");
    }
  }

  return (
    <div className="output-section">
      <div className="output-controls">
        <button type="button" aria-pressed={mode === "summary"}
          onClick={() => setMode("summary")}>Summary</button>
        <button type="button" aria-pressed={mode === "sheet"}
          onClick={() => setMode("sheet")}>{active ? "Sheet rows" : "Sheet row"}</button>
        {mode === "summary" && <button type="button" onClick={() => copySelectedOutput()}>
          {active ? "Copy Discord batch" : "Copy summary"}
        </button>}
      </div>
      {mode === "summary" ? <pre className="output-pre">{summary}</pre> : <>
        <SheetEditor sheets={sheets} batchActive={active}
          copySelectedOutput={() => copySelectedOutput()} copySheetWithHeaders={() => copySelectedOutput(true)} />
        {sheet.split("\n").map((row, index) => {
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
