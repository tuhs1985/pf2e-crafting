import { useRef } from "react";
import { fieldLabels, type Field } from "../utils/sheetLayout";
import type { Part } from "../utils/summaryLayout";
import { SortRow } from "./DesignerControls";

const help: Record<Field,[string,string]> = {
  character:["Name entered for the crafter. Blank without a name.","Kosta"],
  characterLevel:["Crafter’s level.","15"],
  proficiency:["Crafter’s proficiency rank.","legendary"],
  activity:["Kind of work performed.","Crafting"],
  fullActivity:["Work, quantity and item, plus the client when supplied.","Crafting 1 x Striking for Morgan"],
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
  client:["Client name or Discord ID. Blank when omitted. The original Client column uses None.","Morgan"],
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
const money: Field[]=["cost","fee","total","minimum"];

export default function LayoutFields({parts,change,separator,join,labels=false}:{
  parts: Part[]; change:(parts:Part[])=>void; separator:string; join:(value:string)=>void; labels?:boolean
}) {
  const keys=Object.keys(fieldLabels) as Field[];
  const available=keys.filter(key=>!parts.some(p=>p.field===key));
  const pendingFocus=useRef<Field|null>(null);
  const patch=(i:number,updates:Partial<Part>)=>change(parts.map((p,j)=>i===j ? {...p,...updates}:p));
  return <div className="layout-fields">
    {parts.map(({field,label},i)=><SortRow key={field} items={parts} index={i} name={fieldLabels[field]+" field"}
      change={change} remove={()=>change(parts.filter((_,j)=>i!==j))}>
      <div className="field-config">
        <label>Field
          <select aria-label={"Field "+(i+1)} value={field} onChange={e=>patch(i,{field:e.target.value as Field})}
            ref={node=>{
              if (node && pendingFocus.current===field) {
                pendingFocus.current=null;
                node.focus();
              }
            }}>
            {keys.map(key=><option key={key} value={key} disabled={key!==field && !available.includes(key)}>{fieldLabels[key]}</option>)}
          </select>
        </label>
        <small>{help[field][0]} Example: {help[field][1]}{labels && money.includes(field)?" gp":""}</small>
        {labels && <label>Label
          <input aria-label={"Label for "+fieldLabels[field]} value={label} maxLength={60}
            placeholder="Leave empty to hide" onChange={e=>patch(i,{label:e.target.value})}/>
        </label>}
      </div>
    </SortRow>)}
    <div className="field-choice">
      {parts.length<8 && available.length>0 && <button type="button" onClick={()=>{
        pendingFocus.current=available[0];
        change([...parts,{field:available[0],label:""}]);
      }}>+ Field</button>}
      {parts.length>1 && <label>Separator<input placeholder="No separator" value={separator}
        list="separators" maxLength={30} onChange={e=>join(e.target.value)}/></label>}
    </div>
  </div>;
}
