import { useEffect, useState } from "react";
import { useInteractionNotice } from "./useNotice";
import { findSavedProfile, writeProfiles, downloadJson } from "../utils/profileStorage";
import { profileKey, validateTemplates, type CharacterProfile } from "../utils/characterProfiles";
import { defaultSheetLayout, parseSheetLayout, serializeSheetLayout, validateSheetLayout } from "../utils/sheetLayout";
import { defaultSummary, parseSummary, serializeSummary, validateSummary } from "../utils/summaryLayout";

type Collection<T> = { active:string; templates:{name:string;layout:T}[] };
type Format<T> = {
  title:string; empty:()=>T; defaults:()=>T; validate:(value:unknown)=>T;
  parse:(text:string)=>T; serialize:(layout:T)=>string;
  read:(p?:CharacterProfile)=>Collection<T>;
  settings:(collection:Collection<T>)=>Partial<CharacterProfile>;
};
function selected<T>(c:Collection<T>, name=c.active) {
  return c.templates.find(t=>t.name===name)!.layout;
}
const sheetFormat: Format<ReturnType<typeof defaultSheetLayout>> = {
  title:"Sheet", empty:()=>[], defaults:defaultSheetLayout, validate:validateSheetLayout,
  parse:parseSheetLayout, serialize:serializeSheetLayout,
  read:p=>({active:p?.activeSheetTemplate ?? "Default",
    templates:p?.sheetTemplates ?? [{name:"Default",layout:p?.sheetLayout ?? defaultSheetLayout()}]}),
  settings:c=>({sheetTemplates:c.templates, activeSheetTemplate:c.active, sheetLayout:selected(c)}),
};
const summaryFormat: Format<ReturnType<typeof defaultSummary>> = {
  title:"Summary", empty:()=>[], defaults:defaultSummary, validate:validateSummary,
  parse:parseSummary, serialize:serializeSummary,
  read:p=>({active:p?.activeSummaryTemplate ?? "Default",
    templates:p?.summaryTemplates ?? [{name:"Default",layout:defaultSummary()}]}),
  settings:c=>({summaryTemplates:c.templates, activeSummaryTemplate:c.active}),
};

// Reuse 2.5.1 guest keys in place. Global layouts stay outside character backups.
function guestKey(title:string) {
  return "pf2e-crafting.guest."+title.toLowerCase()+".v1";
}
function readGlobal<T>(format:Format<T>):Collection<T> {
  const raw=localStorage.getItem(guestKey(format.title));
  if(raw===null) return format.read();
  const data=JSON.parse(raw);
  const templates=validateTemplates(data?.templates,format.validate);
  if(!templates.some(t=>t.name===data.active)) throw new Error("Invalid Global template selection.");
  return {active:data.active,templates};
}

function useCollection<T>(format:Format<T>,global:boolean,initial?:CharacterProfile) {
  const [start]=useState(()=>{
    if(!global) return {library:format.read(initial)};
    try { return {library:readGlobal(format)}; }
    catch { return {library:format.read(),error:"Global "+format.title+" templates could not be read. Saved data has been left intact."}; }
  });
  const [collection,setCollection]=useState(start.library);
  const [temporary,setTemporary]=useState<{layout:T;label:string}|null>(null);
  const [owner,setOwner]=useState(initial?.name);
  const [editing,setEditing] = useState(collection.active);
  const [draft,setDraft] = useState(()=>selected(collection));
  const [history,setHistory] = useState<T[]>([]);
  const [fresh,setFresh]=useState(false);
  const [newName,setNewName] = useState<string|null>(null);
  const [notice,tell] = useInteractionNotice();
  const dirty = newName !== null || JSON.stringify(draft)!==JSON.stringify(selected(collection,editing));
  const confirmDiscard = () => !dirty || window.confirm("Discard unsaved "+format.title+" changes?");
  function open(c:Collection<T>,name=c.active) {
    setCollection(c); setEditing(name); setDraft(selected(c,name));
    setFresh(false); setNewName(null); setHistory([]); tell("");
  }
  function load(profile:CharacterProfile) {
    setTemporary(null);
    setOwner(profile.name);
    open(format.read(profile));
  }
  function change(value:T) {
    setHistory(h=>[...h.slice(-49),draft]); setDraft(value); tell("");
  }
  function undo() {
    if (!history.length) return;
    setDraft(history[history.length-1]); setHistory(history.slice(0,-1));
  }
  function fail(e:unknown) { tell(e instanceof Error ? e.message : "Could not update layout."); }
  function persist(c:Collection<T>,name:string) {
    if(global) {
      if(start.error) throw new Error(start.error);
      const stored=readGlobal(format);
      if(stored.active!==collection.active || JSON.stringify(stored.templates)!==JSON.stringify(collection.templates))
        throw new Error("Global templates changed in another tab. Reload before saving.");
      localStorage.setItem(guestKey(format.title),JSON.stringify(c));
    } else {
      if(!owner) throw new Error("Load a character first.");
      const {profiles,index}=findSavedProfile(owner);
      if(index<0) throw new Error("Character save missing. Save the character again first.");
      const stored=format.read(profiles[index]);
      if(stored.active!==collection.active || JSON.stringify(stored.templates)!==JSON.stringify(collection.templates))
        throw new Error("Load this character again before updating its saved layouts.");
      profiles[index]={...profiles[index],...format.settings(c)};
      writeProfiles(profiles);
    }
    open(c,name);
    tell(global?"Saved to Global in this browser.":"Saved for "+owner+".");
  }
  function save(use:boolean) {
    try {
      const name = newName===null ? editing : newName.trim();
      const layout = format.validate(draft);
      const templates = validateTemplates(newName!==null ? [...collection.templates,{name,layout}] :
        collection.templates.map(t=>t.name===name ? {name,layout} : t),format.validate);
      if (newName===null && dirty && !window.confirm("Replace the saved "+name+" layout?")) return;
      persist({templates,active:use ? name : collection.active},name);
      if (use) setTemporary(null);
      return true;
    } catch(e) { fail(e); return false; }
  }
  function startCopy(layout:T,source:string) {
    if(collection.templates.length>=10 || !confirmDiscard()) return false;
    const base=source.trim().slice(0,50) || "Copy";
    let name=base;
    for(let i=1;collection.templates.some(t=>profileKey(t.name)===profileKey(name));i++) {
      const suffix=i===1?" (copy)":" (copy "+i+")";
      name=base.slice(0,50-suffix.length).trimEnd()+suffix;
    }
    setDraft(layout); setHistory([]); setNewName(name); setFresh(true);
    tell("Save this copy to "+owner+".");
    return true;
  }
  function copyTo(target:{startCopy:(layout:T,name:string)=>boolean}) {
    try { return target.startCopy(format.validate(draft),newName??editing); }
    catch(e) { fail(e); return false; }
  }
  function apply(once:boolean,target?:{useLayout:(layout:T,label:string)=>void}) {
    try {
      const layout=format.validate(draft);
      if(!once && !save(true)) return false;
      const label=once?(target?"Global · Temporary layout":"Temporary layout"):"Global · "+(newName??editing).trim();
      if(target) target.useLayout(layout,label);
      else if(once) setTemporary({layout,label});
      return true;
    } catch(e) { fail(e); return false; }
  }
  function select(name:string,activate=false) {
    if (!confirmDiscard()) return;
    try {
      if (activate) { persist({...collection,active:name},name); setTemporary(null); }
      else open(collection,name);
    } catch(e) { fail(e); }
  }
  function startNew() {
    if(!confirmDiscard()) return;
    setDraft(format.empty()); setHistory([]); setNewName(""); setFresh(true); tell("");
  }
  function cancelName() {
    if(fresh) {
      if(!history.length || window.confirm("Discard this new template?")) open(collection,editing);
    } else setNewName(null);
  }
  function remove() {
    if (editing==="Default" || !confirmDiscard() || !window.confirm("Delete "+editing+"?")) return;
    const active = collection.active===editing ? "Default" : collection.active;
    try { persist({active,templates:collection.templates.filter(t=>t.name!==editing)},active); }
    catch(e) { fail(e); }
  }
  async function importFile(file:File) {
    try {
      if (file.size>100000) throw new Error("Layout too large.");
      const next = format.parse(await file.text());
      if (!confirmDiscard()) return;
      change(next); tell(format.title+" layout imported. Save to keep it.");
    } catch(e) { fail(e); }
  }
  function exportFile() {
    try {
      const json=format.serialize(draft);
      if (new Blob([json]).size>100000) throw new Error("Layout exceeds the 100 KB import limit.");
      downloadJson("pf2e-"+format.title.toLowerCase()+"-layout.json",json);
    }
    catch(e) { fail(e); }
  }
  return {title:format.title, collection, savedLayout:selected(collection), layout:temporary?.layout ?? selected(collection),
    owner, error:start.error, temporary, clearTemporary:()=>setTemporary(null),
    apply, copyTo, startCopy, useLayout:(layout:T,label:string)=>setTemporary({layout,label}),
    startNew, cancelName, editing, newName, setNewName, change,
    undo, canUndo:!!history.length, dirty, draft, select, save, remove, notice, importFile, exportFile,
    reset:()=>change(format.defaults()), close:()=>open(collection), load};
}

export function useSheetTemplates(character:string, restoredCharacter?:string) {
  const [initial] = useState(()=>{
    if (restoredCharacter) {
      try {
        const {profiles,index}=findSavedProfile(restoredCharacter);
        return profiles[index];
      } catch { /* Batch recovery is independent of character storage. */ }
    }
  });
  const globals={sheet:useCollection(sheetFormat,true),summary:useCollection(summaryFormat,true)};
  const personal={sheet:useCollection(sheetFormat,false,initial),summary:useCollection(summaryFormat,false,initial)};
  const owner=personal.sheet.owner;
  const owns=!!owner && profileKey(owner)===profileKey(character);
  const working=owns?personal:globals;
  const [tab,setTab]=useState<"summary"|"sheet"|null>(null);
  const [browseGlobal,setBrowseGlobal]=useState(false);
  const global=!owns || browseGlobal;
  const editors=global?globals:personal;
  const all=[globals.summary,globals.sheet,personal.summary,personal.sheet];
  const dirty=all.some(e=>e.dirty);
  const otherDirty=all.some(e=>e.dirty && tab && e!==editors[tab]);
  useEffect(()=>{
    if(!dirty) return;
    const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue="";};
    window.addEventListener("beforeunload",warn);
    return ()=>window.removeEventListener("beforeunload",warn);
  },[dirty]);

  function loadProfile(profile:CharacterProfile) {
    personal.sheet.load(profile); personal.summary.load(profile);
    globals.sheet.clearTemporary(); globals.summary.clearTemporary();
    setBrowseGlobal(false);
  }
  function close() {
    if(dirty && !window.confirm("Discard unsaved Designer changes?")) return;
    all.forEach(e=>e.close());
    setBrowseGlobal(false); setTab(null);
  }
  function copyToCharacter() {
    if(!owns || !global) return;
    const copied=tab==="sheet"?globals.sheet.copyTo(personal.sheet):globals.summary.copyTo(personal.summary);
    if(copied) setBrowseGlobal(false);
  }
  function apply(once:boolean) {
    if(otherDirty && !window.confirm("Discard unsaved changes in other layouts and return to Crafting?")) return;
    const overlay=global && owns;
    const ok=tab==="sheet"
      ? editors.sheet.apply(once,overlay?personal.sheet:undefined)
      : editors.summary.apply(once,overlay?personal.summary:undefined);
    if(!ok || !tab) return;
    all.forEach(e=>{if(once || e!==editors[tab]) e.close();});
    setBrowseGlobal(false); setTab(null);
  }
  // A new name inherits the browser library. Matching names retain the stored profile.
  const summarySettings=JSON.stringify(working.summary.collection.templates)===JSON.stringify(summaryFormat.read().templates)
    ? {} : summaryFormat.settings(working.summary.collection);
  return {...working,tab,setTab,close,apply,loadProfile,summarySettings,editors,global,owns,otherDirty,
    setBrowseGlobal,copyToCharacter};
}
export type SheetTemplates = ReturnType<typeof useSheetTemplates>;
