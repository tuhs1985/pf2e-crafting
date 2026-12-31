import { useState } from "react";
import type { SheetTemplates } from "../hooks/useSheetTemplates";
import { kinds, newLine, visibility, type Line } from "../utils/summaryLayout";
import { RowSample, type SampleProps } from "./RowSample";
import { incomplete, partName } from "../utils/sheetLayout";
import LayoutFields from "./LayoutFields";
import { useAddedRow } from "../hooks/useAddedRow";
import { EditDialog, SortRow } from "./DesignerControls";

export default function SummaryEditor({summary,input}:SampleProps & {summary:SheetTemplates["summary"]}) {
  const {draft,change}=summary;
  const {list,focusAdded}=useAddedRow();
  const [edit,setEdit]=useState<Line|null>(null);
  const adding=edit && !draft.includes(edit);
  let id=1;
  while (draft.some(l=>l.id===id)) id++;
  function insert(line:Line,i:number) {
    change([...draft.slice(0,i),line,...draft.slice(i)]);
  }
  return <fieldset ref={list} className="form-section design-list">
    <legend>Summary lines</legend>
    {draft.map((line,i)=>{
      const title=line.kind==="Fields"
        ? line.caption || line.parts.map(part=>part.label || partName(part)).join(line.separator)
        : line.text || line.kind;
      const type=line.kind!=="Fields"?line.kind:line.parts.length>1?"Group":partName(line.parts[0]);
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
      onClick={()=>setEdit({...newLine(id,"Fields",{field:"",label:""}),separator:" "})}>+ Add line</button>
    {edit && <EditDialog title={adding?"Add line":"Edit line"}
      value={edit} cancel={()=>setEdit(null)}
      validate={l=>l.kind==="Fields" && incomplete(l.parts)?"Choose a field or enter text for each part.":""}
      sample={line=><RowSample input={input} line={line}/>}
      remove={!adding?()=>{change(draft.filter(l=>l!==edit));setEdit(null)}:undefined}
      save={line=>{
        if(line.kind!=="Fields" && incomplete(line.parts)) line={...line,parts:newLine(id,line.kind).parts};
        if(adding) focusAdded();
        change(adding?[...draft,line]:draft.map(l=>l===edit?line:l));setEdit(null);
      }}>
      {(line,update)=><>
        {line.kind==="Fields" ? <LayoutFields labels parts={line.parts} adding={!!adding}
          caption={line.caption??""} separator={line.separator}
          change={(parts,caption)=>update({...line,parts,...(caption!==line.caption && (caption || line.caption)?{caption}:{})})}/> :
          ["Heading","Text"].includes(line.kind) && <label>{line.kind}<input value={line.text} maxLength={200}
            onChange={e=>update({...line,text:e.target.value})}/></label>}
        <details><summary>Line formatting</summary>
          {adding && <label>Line type
            <select value={line.kind} onChange={e=>update({...line,kind:e.target.value as Line["kind"],display:undefined,bold:false,italic:false})}>
              {kinds.map(kind=><option key={kind}>{kind}</option>)}
            </select>
          </label>}
          {["Fields","Text"].includes(line.kind) && <label>Display as
            <select value={line.display??(line.bold?(line.italic?"Bold italic":"Bold"):line.italic?"Italic":"Normal")}
              onChange={e=>{
                const style=e.target.value;
                update({...line,bold:style.startsWith("Bold"),italic:style==="Italic"||style==="Bold italic",
                  display:style==="Heading"||style==="Quote"?style:undefined});
              }}>
              {["Normal","Bold","Italic","Heading","Quote","Bold italic"].map(v=><option key={v}>{v}</option>)}
            </select>
          </label>}
          <label className="inline-check"><input type="checkbox" checked={!!line.gap} onChange={e=>update({...line,gap:e.target.checked})}/> Blank line before</label>
        </details>
        <details><summary>Show when · {line.when}</summary>
          <select aria-label="Show when" value={line.when} onChange={e=>update({...line,when:e.target.value as Line["when"]})}>
            {visibility.map(v=><option key={v}>{v}</option>)}
          </select>
        </details>
      </>}
    </EditDialog>}
  </fieldset>;
}
