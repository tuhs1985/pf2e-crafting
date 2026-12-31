import { useLayoutEffect, useRef, useState } from "react";
import { partName, fieldLabels, moneyFields, type Field } from "../utils/sheetLayout";
import type { Part } from "../utils/summaryLayout";
import { SortRow } from "./DesignerControls";

const groups = {
  Character: ["character","characterLevel","proficiency"],
  Client: ["client","clientName","clientDiscordId","clientMention"],
  Activity: ["activity","fullActivity","activityOnly","description","quantity","upgrade","destination"],
  Item: ["item","level","category","rarity","bulk","material","grade","minimum","packSize","ammoTotal","formulaOwned","formulaOption"],
  Downtime: ["start","date","days","setup","extra","extraSpent","totalDays","daysToMinimum","minimumCost"],
  Roll: ["dc","baseDC","dcMod","dcAdjustment","rarityAdjustment","assured","roll","natural","status","result","unlinkedResult","link"],
  Financial: ["cost","details","baseCost","modifiedCost","orderCost","reduction","formulaCost","runestoneCost","fee","total","loss","materialsLost","materialsRecoverable","stone"],
} satisfies Record<string, Field[]>;

const help: Record<Field,[string,string]> = {
  baseCost:["Per item or pack before Cost Mod. Uses the upgrade difference or 10% transfer price.","100"],
  modifiedCost:["Per item or pack after Cost Mod.","90"],
  orderCost:["Modified cost × quantity, before reductions and purchases.","360"],
  reduction:["Downtime savings for the order. Zero on failure.","24"],
  formulaCost:["Formula purchase for this order. Blank unless purchased.","5"],
  runestoneCost:["Total spent on new runestones. Blank for other orders.","3"],
  materialsLost:["Value lost on failure. Blank on success.","5"],
  materialsRecoverable:["Value recovered on failure. Blank on success.","45"],
  minimumCost:["Lowest successful cost including purchases. Blank without an estimate.","50"],
  daysToMinimum:["Total extra days needed after setup. Blank without an estimate.","18"],
  totalDays:["Days spent including setup. Failure uses setup only.","5"],
  extraSpent:["Days worked after setup. Zero on failure.","3"],
  grade:["Precious material grade. Blank without a material.","Standard"],
  bulk:["Bulk as entered. Blank if omitted.","L"],
  natural:["Natural 1 or 20. Blank otherwise or with Assurance.","20"],
  unlinkedResult:["Outcome and roll without a Discord link.","Success (25)"],
  dcAdjustment:["Custom adjustment only. Zero if omitted.","2"],
  baseDC:["Level-based DC before adjustments or a manual override.","19"],
  rarityAdjustment:["DC increase from rarity alone.","5"],
  activityOnly:["Full activity without the client or mention.","Crafting 1 x Longsword (Silver, Low)"],
  destination:["Rune transfer destination. Blank unless transferring.","Weapon"],
  packSize:["Pieces per pack. Blank for non-ammunition.","10"],
  ammoTotal:["Pieces across all packs. Blank for non-ammunition.","40"],
  formulaOwned:["Whether the crafter already owns the formula.","Yes"],
  formulaOption:["Purchase or Work extra day. Blank when already owned.","Purchase"],
  character:["Name entered for the crafter. Blank without a name.","Kosta"],
  characterLevel:["Crafter’s level.","15"],
  proficiency:["Crafter’s proficiency rank.","legendary"],
  activity:["Kind of work performed.","Crafting"],
  fullActivity:["Adds a Discord mention if supplied, otherwise the name. Omits missing clients.","Crafting 1 x Striking for Morgan"],
  description:["Quantity and item with upgrade or transfer details.","1 x Striking"],
  item:["Item without quantity. Blank without a name.","Striking"],
  quantity:["Number of items or ammunition packs ordered.","2"],
  days:["Start and completion dates. Blank without a start date.","12/25-12/26"],
  start:["First day of work. Blank without a date.","2026-12-25"],
  date:["Last day of work. Blank without a start date.","2026-12-26"],
  setup:["Days spent preparing the order.","1"],
  extra:["Additional days entered for the order.","2"],
  status:["Degree of success without the roll.","Success"],
  result:["Outcome and roll, linked when a Discord link is supplied.","Success (25)"],
  level:["Level of the finished item.","4"],
  dc:["Final difficulty after adjustments.","19"],
  dcMod:["Rarity and custom adjustment. Blank for common items without adjustments.","rare"],
  assured:["Whether Assurance was used.","FALSE"],
  roll:["Total check result.","25"],
  client:["Name first, then Discord ID. If both are missing, the default sheet column shows None.","Morgan"],
  clientName:["Name only. Blank without a name.","Morgan"],
  clientDiscordId:["ID only. Blank without an ID.","123456789012345678"],
  clientMention:["Pings the client in Discord. Blank without a 17–20 digit ID.","<@123456789012345678>"],
  link:["Discord message URL. Blank without a roll link.","https://discord.com/channels/123/456/789"],
  cost:["Amount spent after reductions, excluding the crafting fee.","32.5"],
  fee:["Fee charged for the work. Blank when the crafting fee is off.","5"],
  total:["Cost plus the fee. Blank when the crafting fee is off.","37.5"],
  details:["Cost with applicable reductions, materials and other charges.","32.5 gp (reduced by 32.5 gp)"],
  minimum:["Minimum value of precious material. Blank without a material.","2.2"],
  material:["Precious material name. Blank without a material.","Silver"],
  upgrade:["Owned version. Blank unless upgrading.","Striking"],
  category:["Equipment category. Blank if unspecified.","sword"],
  rarity:["Rarity used for this order. Blank if unspecified.","common"],
  loss:["Lost and recoverable materials. Blank on success.","0 gp lost, 5 gp recoverable"],
  stone:["Runestone purchase on failure. Blank otherwise.","3 gp purchased"],
};

const separators=[" ",", "," | "," / "," — ","",": "];
const names=["Space","Comma (,)","Pipe (|)","Slash (/)","Dash (—)","None","Colon (:)","Custom"];

function Formatting({p,index,labels,separator,patch}:{
  p:Part; index:number; labels:boolean; separator:string; patch:(v:Partial<Part>)=>void
}) {
  const [custom,setCustom]=useState(false);
  const sep=p.separator??separator;
  const choice=custom||!separators.includes(sep)?7:separators.indexOf(sep);
  return <details>
    <summary>Formatting</summary>
    {index>0 && <>
      <label>Separator<select value={choice} onChange={e=>{
        const i=Number(e.target.value);
        setCustom(i===7); patch({separator:separators[i]??""});
      }}>{names.map((n,i)=><option key={n} value={i}>{n}</option>)}</select></label>
      {choice===7 && <label>Custom separator<input maxLength={30} value={sep} onChange={e=>patch({separator:e.target.value})}/></label>}
    </>}
    {labels && p.field!=="text" && <label>Field label<input maxLength={60} placeholder="Optional"
      value={p.label} onChange={e=>patch({label:e.target.value})}/></label>}
    <div className="affixes">
      <label>Before<input placeholder="e.g. (" maxLength={60} value={p.before??""} onChange={e=>patch({before:e.target.value})}/></label>
      <label>After<input placeholder="e.g. )" maxLength={60} value={p.after??""} onChange={e=>patch({after:e.target.value})}/></label>
    </div>
    <small>Before and After appear only with this value. Separators appear between values.</small>
  </details>;
}

export default function LayoutFields({parts,change,separator,labels=false,caption,adding}:{
  parts:Part[]; change:(parts:Part[],caption:string)=>void; separator:string; labels?:boolean; caption:string; adding:boolean
}) {
  const [automatic,setAutomatic]=useState(adding);
  const [active,setActive]=useState(0);
  const pending=useRef(false);
  const container=useRef<HTMLDivElement>(null);
  const current=Math.min(active,parts.length-1);
  useLayoutEffect(()=>{
    if(pending.current) {
      container.current?.querySelector<HTMLElement>(".choice")?.focus();
      pending.current=false;
    }
  });
  function add(field:""|"text") {
    const previous=parts.length===1 && !parts[0].field?[]:parts;
    pending.current=true;
    setActive(previous.length);
    change([...previous,{field,label:"",separator:labels?" ":", "}],caption);
  }
  return <>
    <label className="sheet-layout-name">{labels?"Line label":"Column header"}
      <input value={caption} maxLength={60} placeholder="Optional" onChange={e=>{
        setAutomatic(false); change(parts,e.target.value);
      }}/>
    </label>
    <div className="layout-fields" ref={container}>
      {parts.map((p,i)=>{
        const open=current===i;
        const field=p.field;
        function patch(v:Partial<Part>) {
          const suggested=automatic && !i && v.field && v.field!=="text"?fieldLabels[v.field]:caption;
          change(parts.map((x,j)=>i===j?{...x,...v}:x),suggested);
        }
        function expand(){pending.current=true;setActive(i)}
        return <SortRow key={i} className={"part-row"+(open?" open":"")} items={parts} index={i} name={"part "+(i+1)}
          change={next=>{setActive(next.indexOf(parts[current]));change(next,caption)}}
          remove={parts.length>1?()=>{setActive(i<current?current-1:current);change(parts.filter((_,j)=>i!==j),caption)}:undefined}
          expanded={open && <div className="field-config">
            {field==="text"?<label>Text<input className="choice" maxLength={200} value={p.literal??""}
              placeholder="Enter text" onChange={e=>patch({literal:e.target.value})}/></label>:<>
              <label>Field<select className="choice" aria-label={"Field "+(i+1)} value={field}
                onChange={e=>patch({field:e.target.value as Field})}>
                <option value="" disabled>Choose field</option>
                {Object.entries(groups).map(([group,keys])=><optgroup key={group} label={group}>
                  {keys.map(key=><option key={key} value={key} disabled={parts.some((other,j)=>i!==j && other.field===key)}>{fieldLabels[key]}</option>)}
                </optgroup>)}
              </select></label>
              <small>{field?help[field][0]+" Example: "+help[field][1]+(labels&&moneyFields.includes(field)?" gp":""):"Select a field to see a sample."}</small>
            </>}
            <Formatting {...{p,index:i,labels,separator,patch}}/>
          </div>}>
          <button className="row-title" aria-expanded={open} onClick={expand}>{i+1}. {partName(p)}</button>
          {!open && <button aria-label={"Edit part "+(i+1)} onClick={expand}>Edit</button>}
        </SortRow>;
      })}
    </div>
    <div className="field-choice">
      <button disabled={parts.length>=8 || parts.some(p=>!p.field)} onClick={()=>add("")}>+ Field</button>
      <button disabled={parts.length>=8} onClick={()=>add("text")}>+ Text</button>
    </div>
  </>;
}
