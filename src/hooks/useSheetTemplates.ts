import { useState } from "react";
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

// Guests share one library per output in this browser, separate from character backups.
function guestKey(title:string) {
  return "pf2e-crafting.guest."+title.toLowerCase()+".v1";
}
function readGuest<T>(format:Format<T>):Collection<T> {
  const raw=localStorage.getItem(guestKey(format.title));
  if(raw===null) return format.read();
  const data=JSON.parse(raw);
  const templates=validateTemplates(data?.templates,format.validate);
  if(!templates.some(t=>t.name===data.active)) throw new Error("Invalid guest template selection.");
  return {active:data.active,templates};
}

function useCollection<T>(format:Format<T>, character:string, initial?:CharacterProfile) {
  const [collection,setCollection] = useState(()=>{
    if(initial) return format.read(initial);
    try { return readGuest(format); }
    catch { return format.read(); } // Retry on save, never overwrite unreadable guest data.
  });
  const [temporary,setTemporary] = useState<T|null>(null);
  const [owner,setOwner] = useState(initial?.name);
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
    const {profiles,index} = findSavedProfile(character);
    if (index>=0) {
      const stored = format.read(profiles[index]);
      if (!owner || profileKey(owner)!==profileKey(character) ||
        stored.active !== collection.active || JSON.stringify(stored.templates)!==JSON.stringify(collection.templates))
        throw new Error("Load this character again before updating its saved layouts.");
      profiles[index]={...profiles[index],...format.settings(c)};
      writeProfiles(profiles);
    } else if (!owner) {
      const stored=readGuest(format);
      if(stored.active!==collection.active || JSON.stringify(stored.templates)!==JSON.stringify(collection.templates))
        throw new Error("Guest templates changed in another tab. Reload before saving.");
      localStorage.setItem(guestKey(format.title),JSON.stringify(c));
    } else if (profileKey(owner)===profileKey(character)) {
      throw new Error("Character save missing. Save the character again first.");
    }
    open(c,name);
    if(index>=0) tell("Saved for "+profiles[index].name+".");
    else tell(owner?"Session only. Save your new character to keep layouts.":"Saved in this browser as a guest.");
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
  function useOnce() {
    try {
      setTemporary(format.validate(draft));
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
  return {title:format.title, collection, savedLayout:selected(collection), layout:temporary ?? selected(collection),
    temporary, useOnce, startNew, cancelName, editing, newName, setNewName, change,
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
  const sheet=useCollection(sheetFormat,character,initial);
  const summary=useCollection(summaryFormat,character,initial);
  const [tab,setTab]=useState<"summary"|"sheet"|null>(null);
  const loadProfile=(profile:CharacterProfile)=>{ sheet.load(profile); summary.load(profile); };
  function close() {
    if ((sheet.dirty || summary.dirty) && !window.confirm("Discard unsaved Designer changes?")) return;
    sheet.close(); summary.close(); setTab(null);
  }
  function apply(once:boolean) {
    const current=tab==="sheet" ? sheet : summary;
    const other=tab==="sheet" ? summary : sheet;
    if (other.dirty && !window.confirm("Discard unsaved "+other.title+" changes and return to Crafting?")) return;
    if (!(once ? current.useOnce() : current.save(true))) return;
    other.close();
    if (once) current.close();
    setTab(null);
  }
  const summarySettings = JSON.stringify(summary.collection.templates)===JSON.stringify(summaryFormat.read().templates)
    ? {} : summaryFormat.settings(summary.collection);
  return {sheet,summary,tab,setTab,close,apply,loadProfile,summarySettings};
}
export type SheetTemplates = ReturnType<typeof useSheetTemplates>;
