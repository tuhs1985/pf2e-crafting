import type { SheetTemplates } from "../hooks/useSheetTemplates";
import { isNumericSheetColumn } from "../utils/sheetLayout";

interface Props {
  sheets: SheetTemplates;
  batchActive: boolean;
  copySelectedOutput: () => void;
  copySheetWithHeaders: () => void;
}

export default function SheetEditor({ sheets, batchActive, copySelectedOutput, copySheetWithHeaders }: Props) {
  const {
    sheetLayout, sheetTemplates, activeSheetTemplate, creatingSheetTemplate, newSheetTemplateName,
    setNewSheetTemplateName, editingSheetLayout, layoutNotice, layoutInput, selectSheetTemplate,
    deleteSheetTemplate, saveSheetLayout, updateSheetColumn, moveSheetColumn, addBlankColumn,
    removeBlankColumn, exportSheetLayout, importSheetLayout,
  } = sheets;
  const enabledCount = sheetLayout.filter(column => column.enabled).length;

  return (
    <>
      <div className="sheet-template-row">
        <label>Sheet template
          <select value={activeSheetTemplate} onChange={e => selectSheetTemplate(e.target.value)}>
            {sheetTemplates.map(template => <option key={template.name} value={template.name}>{template.name}</option>)}
          </select>
        </label>
        <button type="button" onClick={sheets.beginTemplate}>New</button>
        <button type="button" disabled={activeSheetTemplate === "Default"} onClick={deleteSheetTemplate}>Delete</button>
      </div>
      {creatingSheetTemplate && <div className="sheet-template-new">
        <label>New template name
          <input type="text" maxLength={50} value={newSheetTemplateName}
            onChange={e => setNewSheetTemplateName(e.target.value)} placeholder="e.g. Living World" />
        </label>
        <button type="button" onClick={sheets.cancelTemplate}>Cancel</button>
      </div>}
      <div className="sheet-layout-actions">
        <button type="button" aria-expanded={editingSheetLayout}
          onClick={sheets.toggleEditor}>
          {editingSheetLayout ? "Done editing" : "Edit columns"}
        </button>
        {(editingSheetLayout || creatingSheetTemplate) &&
          <button type="button" onClick={saveSheetLayout}>Save</button>}
        {editingSheetLayout && <>
          <button type="button" onClick={sheets.resetLayout}>Reset</button>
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
                disabled={column.enabled && enabledCount === 1}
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
    </>
  );
}
