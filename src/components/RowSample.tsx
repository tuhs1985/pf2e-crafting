import { useState } from "react";
import type { CraftingInput } from "../utils/crafting";
import { captureOrder, renderSheet } from "../utils/outputFields";
import { renderSummary, type Line } from "../utils/summaryLayout";
import type { SheetColumn } from "../utils/sheetLayout";

// A local approximation of the supported styles. Never interpret pasted HTML.
export function Formatted({source}:{source:string}) {
  return <div className="formatted-summary">{source.split("\n").map((raw,i)=>{
    const quote=raw.startsWith("> ");
    if(quote) raw=raw.slice(2);
    const heading=raw.startsWith("## ");
    let line=heading?raw.slice(3):raw;
    const italic=line.startsWith("_") && line.endsWith("_");
    if(italic) line=line.slice(1,-1);
    const bold=line.startsWith("**") && line.endsWith("**");
    if(bold) line=line.slice(2,-2);
    return <div key={i} style={{borderLeft:quote?"3px solid #888":undefined,paddingLeft:quote?8:0,fontWeight:bold||heading?700:400,fontSize:heading?"1.25em":undefined,fontStyle:italic?"italic":undefined}}>
      {line.split("**").map((part,j)=>j%2?<strong key={j}>{part}</strong>:part.replace(/\\(.)/g,"$1"))}
    </div>;
  })}</div>;
}


export type SampleProps={input:CraftingInput};
export function RowSample({input,line,column}:SampleProps & {line?:Line;column?:SheetColumn}) {
  const [sample,setSample]=useState("Both");
  const order=captureOrder({...input,clientName:["Both","Name only"].includes(sample)?"Morgan":"",
    clientDiscordId:["Both","ID only"].includes(sample)?"123456789012345678":""});
  const source=line?renderSummary(order,[{...line,enabled:true}]):"";
  return <div className="row-sample">
    <label>Live example<select aria-label="Sample client" value={sample} onChange={e=>setSample(e.target.value)}>
      {["Both","Name only","ID only","Neither"].map(s=><option key={s}>{s==="Both"?"Name and ID":s}</option>)}
    </select></label>
    <div aria-live="polite">{column?<div className="formatted-summary"><strong>{column.label}</strong><div>{renderSheet(order,[{...column,enabled:true}])}</div></div>:
      source?<Formatted source={source}/>:<small>Hidden for this sample.</small>}</div>
  </div>;
}
