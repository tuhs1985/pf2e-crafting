import { useLayoutEffect, useRef, useState } from "react";
import type { SheetTemplates } from "../hooks/useSheetTemplates";
import { captureOrder, renderSheet } from "../utils/outputFields";
import { renderSummary } from "../utils/summaryLayout";
import type { CraftingInput, ResultType } from "../utils/crafting";
import { Formatted } from "./RowSample";
import SheetEditor from "./SheetEditor";
import SummaryEditor from "./SummaryEditor";
import { Dialog } from "./DesignerControls";
import { WorkspaceFooter } from "./Workspace";
import "./Designer.css";

const example:CraftingInput={
  character:"Ada",characterLevel:7,proficiency:"master",itemName:"Longsword",itemLevel:2,
  itemCategory:"sword",itemRarity:"common",itemBulk:"1",itemCost:44,quantity:1,
  preciousMaterial:{name:"Silver",grade:"Low",minimumGpPerItem:2.2},
  hasFormula:true,formulaOption:"",startDate:"2026-03-10",setupDays:1,additionalDays:2,
  useAssurance:false,craftingDC:16,dcAdjustment:0,craftingRoll:22,clientName:"Morgan",craftingFee:{},
};
const examples:Record<string,Partial<CraftingInput>>={
  Crafting:{}, Upgrade:{preciousMaterial:undefined,itemName:"Striking (Greater)",upgradeFrom:"Striking",itemCost:1000},
  Transfer:{preciousMaterial:undefined,itemName:"Striking",runeTransfer:"runestone",runestoneCost:3,itemCost:65},
  "Client with Discord ID":{clientDiscordId:"123456789012345678"},
  "No client or fee":{clientName:"",craftingFee:undefined,preciousMaterial:undefined},
};
const rolls:Record<ResultType,number>={"Critical Success":28,Success:22,Failure:12,"Critical Failure":5};

type Editor = SheetTemplates["sheet"] | SheetTemplates["summary"];

export function TemplatePicker({editor}:{editor:Editor}) {
  const [files,setFiles]=useState(false);
  const file=useRef<HTMLInputElement>(null);
  return <div className="template-picker">
    <select aria-label={editor.title+" template"} value={editor.editing} onChange={e=>editor.select(e.target.value)}>
      {editor.collection.templates.map(t=><option key={t.name}>{t.name}</option>)}
    </select>
    <button onClick={()=>setFiles(true)}>Files</button>
    <input ref={file} type="file" accept=".json,application/json" hidden onChange={e=>{
      const f=e.target.files?.[0]; e.target.value=""; if(f) void editor.importFile(f);
    }}/>
    {files && <Dialog title={editor.title+" layout files"} cancel={()=>setFiles(false)}>
      <p>Export this draft or import a layout for review. Save it to keep changes.</p>
      <div className="dialog-actions">
        <button onClick={()=>{editor.exportFile();setFiles(false)}}>Export layout</button>
        <button onClick={()=>{file.current?.click();setFiles(false)}}>Import layout</button>
        <button onClick={()=>setFiles(false)}>Cancel</button>
      </div>
    </Dialog>}
  </div>;
}

function TemplateTools({editor,applied}:{editor:Editor;applied:Editor}) {
  const {collection,editing,newName,setNewName}=editor;
  return <>
    <div className="sheet-template-row">
      <small>In use: {applied.temporary?.label ?? (editor!==applied?"Character · ":"")+applied.collection.active}</small>
      <button disabled={newName!==null || collection.templates.length>=10} onClick={editor.startNew}>New</button>
      <button disabled={newName!==null || collection.templates.length>=10} onClick={()=>setNewName("")}>Duplicate</button>
      <button disabled={editing==="Default" || newName!==null} onClick={editor.remove}>Delete</button>
    </div>
    {collection.templates.length>=10 && <small>10 templates saved. Delete one to make room.</small>}
    {newName!==null && <div className="sheet-template-new">
      <label>New template name<input autoFocus maxLength={50} value={newName} onChange={e=>setNewName(e.target.value)}/></label>
      <button onClick={editor.cancelName}>Cancel</button>
    </div>}
  </>;
}

export default function Designer({sheets}:{sheets:SheetTemplates}) {
  const {tab,setTab,global,owns,editors:{sheet,summary}}=sheets;
  const applied=tab==="summary"?sheets.summary:sheets.sheet;
  const full=applied.collection.templates.length>=10;
  const editor=tab==="summary"?summary:sheet;
  const [sample,setSample]=useState("Crafting");
  const [result,setResult]=useState<ResultType>("Success");
  const [view,setView]=useState("Preview");
  const input={...example,...examples[sample],craftingRoll:rolls[result]};
  const order=captureOrder(input,result);
  const source=renderSummary(order,summary.draft,view==="Plain text");
  const cells=renderSheet(order,sheet.draft).split("\t");
  const start=useRef<HTMLElement>(null);
  const preview=useRef<HTMLElement>(null);
  useLayoutEffect(()=>{
    const old=document.activeElement;
    const y=window.scrollY;
    start.current?.focus();
    window.scrollTo(0,0);
    return ()=>{requestAnimationFrame(()=>{
      if(old instanceof HTMLElement) old.focus({preventScroll:true});
      window.scrollTo(0,y);
    });};
  },[]);
  return <>
    <section className="crafting-entry-pane designer" tabIndex={-1} ref={start} aria-label="Layout editor">
      <div className="design-card">
        <div className="design-heading">
          <h2>Template designer</h2>
          <button disabled={!editor.canUndo} onClick={editor.undo}>Undo</button>
          <button className="phone-jump" aria-label="Jump to preview ↓" onClick={()=>{preview.current?.focus(); preview.current?.scrollIntoView();}}>Preview ↓</button>
        </div>
        <div className="library-tools">
          {owns ? <>
            <label>Library
              <select aria-label="Template library" value={global?"global":"character"}
                onChange={e=>sheets.setBrowseGlobal(e.target.value==="global")}>
                <option value="character">Character</option>
                <option value="global">Global</option>
              </select>
            </label>
            {global && <button disabled={full} onClick={sheets.copyToCharacter}>Copy to character</button>}
            {global && full && <small>Character has 10 templates. Use once or delete one to copy.</small>}
          </> : <small>Global library · This browser</small>}
          {sheets.otherDirty && <small>Unsaved changes in another layout</small>}
          {editor.error && <small role="alert">{editor.error}</small>}
        </div>
        <TemplateTools editor={editor} applied={applied}/>
        <div className="design-tabs">
          <button aria-pressed={tab==="summary"} onClick={()=>setTab("summary")}>Summary</button>
          <button aria-pressed={tab==="sheet"} onClick={()=>setTab("sheet")}>Sheet</button>
        </div>
        {tab==="summary"?<SummaryEditor summary={summary} input={input}/>:<SheetEditor sheet={sheet} input={input}/>}
        <div className="template-actions">
          {editor.notice && <p role="status">{editor.notice}</p>}
          <div className="design-heading">
            <small>{editor.dirty?"Unsaved changes":editor.editing}</small>
            <button onClick={editor.reset}>Reset layout</button>
            <button onClick={()=>sheets.apply(true)}>Use once</button>
          </div>
          <div className="save-design">
            <button onClick={()=>editor.save(false)}>Save template</button>
            <button onClick={()=>sheets.apply(false)}>Save and use</button>
          </div>
        </div>
      </div>
    </section>
    <section className="crafting-results-pane designer designer-preview" ref={preview} tabIndex={-1} aria-label="Sample preview">
      <div className="design-card">
        <div className="design-heading"><h2>{tab==="summary"?"Sample summary":"Sample sheet row"}</h2>
          <button className="phone-jump" aria-label="Back to editor ↑" onClick={()=>{start.current?.focus(); window.scrollTo(0,0);}}>↑ Editor</button>
        </div>
        <div className="design-tools">
          <label>Sample<select value={sample} onChange={e=>setSample(e.target.value)}>
            {Object.keys(examples).map(k=><option key={k}>{k}</option>)}</select></label>
          <label>Outcome<select value={result} onChange={e=>setResult(e.target.value as ResultType)}>
            {Object.keys(rolls).map(k=><option key={k}>{k}</option>)}</select></label>
        </div>
        {tab==="summary"? <>
          <div className="design-tabs">{["Preview","Markdown","Plain text"].map(v=>
            <button key={v} aria-pressed={view===v} onClick={()=>setView(v)}>{v}</button>)}</div>
          {!source.trim()?<p>No matching lines for this sample.</p>:view==="Preview"?<Formatted source={source}/>:<pre>{source}</pre>}
        </>:<div className="sheet-preview">
          {sheet.draft.filter(c=>c.enabled).map((c,i)=><div className="sheet-preview-pair" key={c.id}>
            <span className="sheet-preview-label">{c.label||"Blank column"}</span>
            <span className="sheet-preview-value">{cells[i]}</span>
          </div>)}
        </div>}
        <div className="design-heading">
          <small>Sample values only</small>
          <button onClick={()=>{setSample("Crafting");setResult("Success")}}>Reset sample</button>
        </div>
      </div>
      <WorkspaceFooter/>
    </section>
  </>;
}
