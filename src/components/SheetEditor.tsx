import { useState } from "react";
import type { SheetTemplates } from "../hooks/useSheetTemplates";
import { canNegate, columnFields, fieldLabels, type SheetColumn } from "../utils/sheetLayout";
import LayoutFields from "./LayoutFields";
import { EditDialog, SortRow } from "./DesignerControls";

export default function SheetEditor({sheet}:{sheet:SheetTemplates["sheet"]}) {
  const {draft,change}=sheet;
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
    const copy=fields.length ? {...column,id:nextId("custom-"),fields,separator:column.separator??", "}
      : {...column,id:nextId("blank-")};
    change([...draft.slice(0,index+1),copy,...draft.slice(index+1)]);
  }
  return <fieldset className="form-section design-list">
    <legend>Sheet columns</legend>
    {draft.map((c,i)=>{
      const fields=columnFields(c);
      const name=c.label || "Blank column";
      return <SortRow className="sheet-layout-column" key={c.id} items={draft} index={i} name={c.label||"blank column"}
        change={change} duplicate={draft.length<35?()=>duplicate(c,i):undefined}
        remove={!fields.length && (!c.enabled || count>1) ? ()=>change(draft.filter(x=>x!==c)):undefined}>
        <input type="checkbox" aria-label={"Show "+name} checked={c.enabled}
          disabled={count===1 && c.enabled} onChange={e=>change(draft.map(col=>col===c?{...c,enabled:e.target.checked}:col))}/>
        {fields.length ? <>
          <button className="row-title" onClick={()=>setEdit(c)}>{name}
            {fields.length>1 && <small>{fields.map(key=>fieldLabels[key]).join(c.separator)}</small>}
          </button>
          <small className="row-type">{c.negative?"Negative":fields.length>1?"Group":canNegate(c)?"Number":"Text"}</small>
          <button aria-label={"Edit "+name} onClick={()=>setEdit(c)}>Edit</button>
        </> : <span className="row-title">{name}</span>}
      </SortRow>;
    })}
    <div className="design-tabs add-columns">
      <button disabled={draft.length>=35} onClick={()=>setEdit({id:nextId("custom-"),label:"Item name",enabled:true,fields:["item"]})}>+ Add column</button>
      <button aria-label="Add blank column" disabled={draft.length>=35} onClick={()=>change([...draft,{id:nextId("blank-"),label:"",enabled:true}])}>+ Blank column</button>
    </div>
    {edit && <EditDialog value={edit} title={adding?"Add column":"Edit column"} cancel={()=>setEdit(null)}
      validate={c=>c.label.trim()?"":"Enter a column header."}
      remove={!adding && typeof edit.id==="string" && (!edit.enabled || count>1)
        ? ()=>{change(draft.filter(c=>c!==edit));setEdit(null)}:undefined}
      save={value=>{
        const column={...value,label:value.label.trim()};
        change(adding?[...draft,column]:draft.map(c=>c===edit?column:c));
        setEdit(null);
      }}>
      {(c,update)=><>
        <label className="sheet-layout-name">Header
          <input maxLength={60} value={c.label} onChange={e=>update({...c,label:e.target.value})}/>
        </label>
        <LayoutFields parts={columnFields(c).map(field=>({field,label:""}))}
          change={parts=>{
            const column={...c,fields:parts.map(p=>p.field),separator:c.separator??", "};
            if (!canNegate(column)) delete column.negative;
            update(column);
          }} separator={c.separator??", "} join={separator=>update({...c,separator})}/>
        {canNegate(c) && <div className="design-tools"><label><input type="checkbox" checked={!!c.negative}
          onChange={e=>update({...c,negative:e.target.checked})}/>Negative</label></div>}
      </>}
    </EditDialog>}
  </fieldset>;
}
