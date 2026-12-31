import { useState } from "react";
import type { SheetTemplates } from "../hooks/useSheetTemplates";
import { incomplete, partName, canNegate, columnFields, type SheetColumn } from "../utils/sheetLayout";
import { RowSample, type SampleProps } from "./RowSample";
import LayoutFields from "./LayoutFields";
import { useAddedRow } from "../hooks/useAddedRow";
import { EditDialog, SortRow } from "./DesignerControls";

export default function SheetEditor({sheet,input}:SampleProps & {sheet:SheetTemplates["sheet"]}) {
  const {draft,change}=sheet;
  const {list,focusAdded}=useAddedRow();
  const [edit,setEdit]=useState<SheetColumn|null>(null);
  const adding=edit && !draft.includes(edit);
  const count=draft.filter(c=>c.enabled).length;
  function nextId(prefix:string) {
    let n=1;
    while (draft.some(c=>c.id===prefix+n)) n++;
    return prefix+n;
  }
  function duplicate(column:SheetColumn,index:number) {
    const fields=columnFields(column);
    const copy=column.parts?{...column,id:nextId("custom-")}:fields.length ? {...column,id:nextId("custom-"),fields,separator:column.separator??", "}
      : {...column,id:nextId("blank-")};
    change([...draft.slice(0,index+1),copy,...draft.slice(index+1)]);
  }
  return <fieldset ref={list} className="form-section design-list">
    <legend>Sheet columns</legend>
    {draft.map((c,i)=>{
      const parts=c.parts??columnFields(c).map(field=>({field,label:""}));
      const name=c.label || (parts.length ? partName(parts[0]) : "Blank column");
      return <SortRow className="sheet-layout-column" key={c.id} items={draft} index={i} name={name}
        change={change} duplicate={draft.length<35?()=>duplicate(c,i):undefined}
        remove={!parts.length ? ()=>change(draft.filter(x=>x!==c)):undefined}>
        <input type="checkbox" aria-label={"Show "+name} checked={c.enabled}
          disabled={count===1 && c.enabled} onChange={e=>change(draft.map(col=>col===c?{...c,enabled:e.target.checked}:col))}/>
        {parts.length ? <>
          <button className="row-title" onClick={()=>setEdit(c)}>{name}
            {parts.length>1 && <small>{parts.map(partName).join(c.separator??", ")}</small>}
          </button>
          <small className="row-type">{c.negative?"Negative":parts.length>1?"Group":canNegate(c)?"Number":"Text"}</small>
          <button aria-label={"Edit "+name} onClick={()=>setEdit(c)}>Edit</button>
        </> : <span className="row-title">{name}</span>}
      </SortRow>;
    })}
    <div className="design-tabs add-columns">
      <button disabled={draft.length>=35} onClick={()=>setEdit({id:nextId("custom-"),label:"",enabled:true,parts:[{field:"",label:""}]})}>+ Add column</button>
      <button aria-label="Add blank column" disabled={draft.length>=35} onClick={()=>change([...draft,{id:nextId("blank-"),label:"",enabled:true}])}>+ Blank column</button>
    </div>
    {edit && <EditDialog value={edit} title={adding?"Add column":"Edit column"} cancel={()=>setEdit(null)}
      sample={c=><RowSample input={input} column={c}/>}
      validate={c=>c.parts && incomplete(c.parts)?"Choose a field or enter text for each part.":""}
      remove={!adding && typeof edit.id==="string"
        ? ()=>{change(draft.filter(c=>c!==edit));setEdit(null)}:undefined}
      save={value=>{
        const column={...value,label:value.label.trim()};
        if(adding) focusAdded();
        change(adding?[...draft,column]:draft.map(c=>c===edit?column:c));
        setEdit(null);
      }}>
      {(c,update)=><>
        <LayoutFields parts={c.parts??columnFields(c).map(field=>({field,label:""}))}
          adding={!!adding} caption={c.label} separator={c.separator??", "}
          change={(parts,label)=>{
            const original=columnFields(c);
            if(!c.parts && label.trim() && original.length===parts.length && parts.every((p,i)=>p.field===original[i] && Object.keys(p).length===2)) {
              update({...c,label}); return;
            }
            const column:SheetColumn={id:c.id,enabled:c.enabled,label,
              parts:parts.map(p=>({...p,separator:p.separator??c.separator??", "}))};
            if(c.negative && canNegate(column)) column.negative=true;
            update(column);
          }}/>
        {canNegate(c) && <label className="inline-check"><input type="checkbox" checked={!!c.negative}
          onChange={e=>update({...c,negative:e.target.checked})}/>Negative value</label>}
      </>}
    </EditDialog>}
  </fieldset>;
}
