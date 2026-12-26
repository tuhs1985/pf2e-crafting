import { useState } from "react";
import type { SheetTemplates } from "../hooks/useSheetTemplates";
import { kinds, newLine, visibility, type Line } from "../utils/summaryLayout";
import { fieldLabels } from "../utils/sheetLayout";
import LayoutFields from "./LayoutFields";
import { EditDialog, SortRow } from "./DesignerControls";

export default function SummaryEditor({summary}:{summary:SheetTemplates["summary"]}) {
  const {draft,change}=summary;
  const [edit,setEdit]=useState<Line|null>(null);
  const adding=edit && !draft.includes(edit);
  let id=1;
  while (draft.some(l=>l.id===id)) id++;
  function insert(line:Line,i:number) {
    change([...draft.slice(0,i),line,...draft.slice(i)]);
  }
  return <fieldset className="form-section design-list">
    <legend>Summary lines</legend>
    {draft.map((line,i)=>{
      const title=line.kind==="Fields"
        ? line.parts.map(part=>part.label || fieldLabels[part.field]).join(line.separator)
        : line.text || line.kind;
      const type=line.kind!=="Fields"?line.kind:line.parts.length>1?"Group":fieldLabels[line.parts[0].field];
      return <SortRow key={line.id} items={draft} index={i} name={"line "+(i+1)} change={change}
        duplicate={draft.length<40?()=>insert({...line,id},i+1):undefined}>
        <input type="checkbox" aria-label={"Show line "+(i+1)} checked={line.enabled}
          onChange={e=>change(draft.map(l=>l===line?{...line,enabled:e.target.checked}:l))}/>
        <button className="row-title" onClick={()=>setEdit(line)}>{title}</button>
        <small className="row-type">{line.when!=="Always"?line.when:type===title?"Field":type}</small>
        <button aria-label={"Edit line "+(i+1)} onClick={()=>setEdit(line)}>Edit</button>
      </SortRow>;
    })}
    <button type="button" className="add-field" disabled={draft.length>=40}
      onClick={()=>setEdit(newLine(id,"Fields"))}>+ Add field</button>
    {edit && <EditDialog title={(adding?"Add ":"Edit ")+(edit.kind==="Fields"?"field":edit.kind.toLowerCase())}
      value={edit} cancel={()=>setEdit(null)}
      remove={!adding && draft.length>1?()=>{change(draft.filter(l=>l!==edit));setEdit(null)}:undefined}
      save={line=>{change(adding?[...draft,line]:draft.map(l=>l===edit?line:l));setEdit(null)}}>
      {(line,update)=><>
        {adding && <label>Line type
          <select value={line.kind} onChange={e=>update({...line,kind:e.target.value as Line["kind"]})}>
            {kinds.map(kind=><option key={kind} value={kind}>{kind==="Fields"?"Field":kind}</option>)}
          </select>
        </label>}
        {line.kind==="Fields" ? <LayoutFields labels parts={line.parts} change={parts=>update({...line,parts})}
          separator={line.separator} join={separator=>update({...line,separator})}/> :
          ["Heading","Text"].includes(line.kind) && <label>{line.kind}<input value={line.text} maxLength={200}
            onChange={e=>update({...line,text:e.target.value})}/></label>}
        {["Fields","Text"].includes(line.kind) && <div className="design-tools">
          <label><input type="checkbox" checked={line.bold} onChange={e=>update({...line,bold:e.target.checked})}/> Bold</label>
          <label><input type="checkbox" checked={line.italic} onChange={e=>update({...line,italic:e.target.checked})}/> Italic</label>
        </div>}
        <label>Show when<select value={line.when} onChange={e=>update({...line,when:e.target.value as Line["when"]})}>
          {visibility.map(v=><option key={v}>{v}</option>)}
        </select></label>
      </>}
    </EditDialog>}
  </fieldset>;
}
