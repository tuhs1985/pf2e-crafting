import { useRef } from "react";
import { fieldLabels, moneyFields, type Field } from "../utils/sheetLayout";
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
            {Object.entries(groups).map(([group,fields])=><optgroup key={group} label={group}>
              {fields.map(key=><option key={key} value={key} disabled={key!==field && !available.includes(key)}>{fieldLabels[key]}</option>)}
            </optgroup>)}
          </select>
        </label>
        <small>{help[field][0]} Example: {help[field][1]}{labels && moneyFields.includes(field)?" gp":""}</small>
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
