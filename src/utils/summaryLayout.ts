import { composeParts, validateParts, type Part, moneyFields, validText, type Field } from "./sheetLayout";
import type { SubmittedOrder } from "./outputFields";

export const visibility = ["Always","Crafting","Upgrade","Transfer","Success","Critical Success","Failure","Critical Failure"] as const;
export const kinds = ["Fields","Heading","Text","Divider","Blank"] as const;
export type { Part } from "./sheetLayout";
export type Line = {
  caption?:string; gap?:boolean; display?:"Heading"|"Quote";
  id: number; kind: typeof kinds[number]; enabled: boolean; when: typeof visibility[number];
  parts: Part[]; separator: string; text: string; bold: boolean; italic: boolean;
};
export type SummaryLayout = Line[];

export function newLine(id: number, kind: Line["kind"], ...parts: Part[]): Line {
  return { id, kind, enabled: true, when: "Always", parts: parts.length ? parts : [{field:"item",label:""}],
    separator: " | ", text: "", bold: false, italic: false };
}
export function defaultSummary(): SummaryLayout {
  const rows: [Field,string][][] = [
    [["character","Character"]], [["fullActivity","Activity"]], [["days","Days"]],
    [["level","Item Level"],["dc","DC"]], [["result","Result"]], [["details","Cost"]],
    [["loss","Materials"]], [["stone","Runestone"]], [["fee","Crafting fee"]], [["total","Total charged"]],
  ];
  return rows.map((row,i) => newLine(i+1, "Fields", ...row.map(([field,label]) => ({field,label}))));
}

export function validateSummary(value: unknown): SummaryLayout {
  const fail = () => new Error("Invalid summary layout. Check the lines and fields.");
  if (!Array.isArray(value) || !value.length || value.length > 40) throw fail();
  const ids = new Set<number>();
  const lines = value.map((line: Line) => {
    if (!line || !Number.isSafeInteger(line.id) || line.id < 1 || line.id > 1000000 || ids.has(line.id) ||
      !kinds.includes(line.kind) || !visibility.includes(line.when) || !validText(line.separator,30) ||
      !validText(line.text,200) || !Array.isArray(line.parts) || !line.parts.length || line.parts.length > 8 ||
      [line.bold,line.italic,line.enabled].some(v=>typeof v !== "boolean")) throw fail();
    ids.add(line.id);
    const {id,kind,enabled,when,separator,text,bold,italic} = line;
    const parts=validateParts(line.parts);
    const clean:Line={id,kind,enabled,when,parts,separator,text,bold,italic};
    if (line.caption!==undefined) {
      if(!validText(line.caption,60)) throw fail();
      clean.caption=line.caption;
    }
    if(line.gap!==undefined) {
      if(typeof line.gap!=="boolean") throw fail();
      clean.gap=line.gap;
    }
    if(line.display!==undefined) {
      if(line.display!=="Heading" && line.display!=="Quote") throw fail();
      clean.display=line.display;
    }
    return clean;
  });
  if (!lines.some(l=>l.enabled && (l.kind==="Fields" || (["Heading","Text"].includes(l.kind) && l.text.trim()))))
    throw new Error("Show at least one field or text line.");
  return lines;
}

export function parseSummary(text: string) {
  if (text.length > 100000) throw new Error("Layout too large.");
  const data = JSON.parse(text);
  if (![2,3].includes(data?.version) || data.kind !== "summary") throw new Error("Choose a summary layout.");
  const lines=validateSummary(data.lines);
  if(data.version===2 && extendedSummary(lines)) throw new Error("Unsupported summary version.");
  return lines;
}
export const extendedSummary=(lines:SummaryLayout)=>lines.some(l=>l.caption!==undefined || l.gap!==undefined || l.display ||
  l.parts.some(p=>p.field==="text" || p.separator!==undefined || p.before!==undefined || p.after!==undefined));
export function serializeSummary(lines: SummaryLayout) {
  return JSON.stringify({version:extendedSummary(lines)?3:2,kind:"summary",lines:validateSummary(lines)});
}

const inert = (s: string) => s.replace(/@/g,"@\u200b");
const literal = (s: string) => inert(s).replace(/[\\*_~|`<>[\]#]/g, "\\$&");

export function renderSummary(order: SubmittedOrder, layout: SummaryLayout, plain = false) {
  const {fields,result} = order;
  const text = plain ? (s:string)=>s : literal;
  const output: string[] = [];
  for (const line of layout) {
    if (!line.enabled || !["Always",result,fields.activity].includes(line.when)) continue;
    if (line.kind === "Blank") { output.push(""); continue; }
    let content = text(line.text);
    if (line.kind === "Divider") content = "────────";
    if (line.kind === "Heading" && content && !plain) content = "## " + content;
    if (line.kind === "Fields") {
      const label=(s:string)=>plain?s+": ":"**"+text(s)+":** ";
      content = composeParts(line.parts,line.separator,field=>{
        let value = field === "fee" ? order.feeText : fields[field];
        if (!value) return "";
        const mention = fields.clientMention;
        if ((field === "fullActivity" || field === "clientMention") && mention && value.endsWith(mention)) {
          value = inert(value.slice(0,-mention.length)) + mention;
        } else if (field !== "result") value = inert(value);
        if (plain && field === "result") value = value.replace(/^\[(.*)\]\(.*\)$/,"$1");
        if (moneyFields.includes(field)) value += " gp";
        if ((field==="dcAdjustment" || field==="rarityAdjustment") && Number(value)>0) value = "+"+value;
        return value;
      },text,label,plain?s=>s:inert);
      if(content && line.caption) content=label(line.caption)+content;
    }
    if (!content) continue;
    if (!plain && line.bold) content = "**"+content+"**";
    if (!plain && line.italic) content = "_"+content+"_";
    if(!plain && line.display) content=(line.display==="Quote"?"> ":"## ")+content;
    if(line.gap) output.push("");
    output.push(content);
  }
  return output.length ? output.join("\n")+"\n" : "";
}
