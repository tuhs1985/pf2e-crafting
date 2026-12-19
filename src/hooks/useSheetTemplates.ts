import { useEffect, useRef, useState } from "react";
import {
  defaultSheetLayout, parseSheetLayout, serializeSheetLayout, validateSheetLayout, type SheetLayout,
} from "../utils/sheetLayout";
import {
  storageKey, profileKey, parseProfiles, serializeProfiles, validateSheetTemplates,
  type CharacterProfile, type SheetTemplate,
} from "../utils/characterProfiles";

function templateSelection(profile?: CharacterProfile) {
  const sheetTemplates = profile?.sheetTemplates ?? [
    { name: "Default", layout: profile?.sheetLayout ?? defaultSheetLayout() },
  ];
  const activeSheetTemplate = profile?.activeSheetTemplate ?? "Default";
  const sheetLayout = sheetTemplates.find(template => template.name === activeSheetTemplate)!.layout;
  return { sheetTemplates, activeSheetTemplate, sheetLayout };
}

function restoreTemplates(character?: string) {
  if (character !== undefined) {
    try {
      const saved = localStorage.getItem(storageKey);
      const profile = saved ? parseProfiles(saved).find(p => profileKey(p.name) === profileKey(character)) : undefined;
      if (profile) return templateSelection(profile);
    } catch { /* A batch remains usable with the default layout. */ }
  }
  return templateSelection();
}

export function useSheetTemplates(character: string, restoredCharacter?: string) {
  const [initial] = useState(() => restoreTemplates(restoredCharacter));
  const [sheetLayout, setSheetLayout] = useState(initial.sheetLayout);
  const [sheetTemplates, setSheetTemplates] = useState<SheetTemplate[]>(initial.sheetTemplates);
  const [activeSheetTemplate, setActiveSheetTemplate] = useState(initial.activeSheetTemplate);
  const [creatingSheetTemplate, setCreatingSheetTemplate] = useState(false);
  const [newSheetTemplateName, setNewSheetTemplateName] = useState("");
  const [editingSheetLayout, setEditingSheetLayout] = useState(false);
  const [layoutNotice, updateLayoutNotice] = useState("");
  const layoutNoticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function setLayoutNotice(message: string) {
    if (layoutNoticeTimer.current !== null) clearTimeout(layoutNoticeTimer.current);
    layoutNoticeTimer.current = null;
    updateLayoutNotice(message);
  }
  useEffect(() => {
    if (!layoutNotice) return;
    const dismiss = () => {
      if (layoutNoticeTimer.current !== null) return;
      layoutNoticeTimer.current = setTimeout(() => {
        layoutNoticeTimer.current = null;
        updateLayoutNotice("");
      }, 0);
    };
    const events = ["click", "keyup", "input", "change", "scroll", "wheel", "touchmove"];
    for (const event of events) document.addEventListener(event, dismiss, { capture: true, passive: true });
    return () => {
      if (layoutNoticeTimer.current !== null) clearTimeout(layoutNoticeTimer.current);
      layoutNoticeTimer.current = null;
      for (const event of events) document.removeEventListener(event, dismiss, true);
    };
  }, [layoutNotice]);
  const layoutInput = useRef<HTMLInputElement>(null);

  function loadProfile(profile: CharacterProfile) {
    const selected = templateSelection(profile);
    setSheetTemplates(selected.sheetTemplates);
    setActiveSheetTemplate(selected.activeSheetTemplate);
    setSheetLayout(selected.sheetLayout);
    setLayoutNotice("");
  }

  function savedProfile(profile: CharacterProfile) {
    if (profile.sheetTemplates) setSheetTemplates(profile.sheetTemplates);
    setLayoutNotice("");
  }

  const updateSheetColumn = (id: SheetLayout[number]["id"], change: Partial<SheetLayout[number]>) => {
    setLayoutNotice("");
    setSheetLayout(current => current.map(column => column.id === id ? { ...column, ...change } : column));
  };

  const moveSheetColumn = (index: number, direction: -1 | 1) => {
    const next = [...sheetLayout];
    const swap = index + direction;
    if (swap < 0 || swap >= next.length) return;
    [next[index], next[swap]] = [next[swap], next[index]];
    setLayoutNotice("");
    setSheetLayout(next);
  };

  const addBlankColumn = () => {
    const ids = sheetLayout.filter(column => typeof column.id === "string");
    if (ids.length >= 20) { setLayoutNotice("A layout can have up to 20 blank columns."); return; }
    const nextId = Math.max(0, ...ids.map(column => Number(String(column.id).slice(6)))) + 1;
    setSheetLayout([...sheetLayout, { id: `blank-${nextId}`, label: "", enabled: true }]);
    setLayoutNotice("");
  };

  const removeBlankColumn = (id: string) => {
    setSheetLayout(sheetLayout.filter(column => column.id !== id));
    setLayoutNotice("");
  };

  const selectSheetTemplate = (name: string) => {
    const current = sheetTemplates.find(template => template.name === activeSheetTemplate);
    const next = sheetTemplates.find(template => template.name === name);
    if (!next) return;
    if (current && JSON.stringify(sheetLayout) !== JSON.stringify(current.layout) &&
      !window.confirm("Discard unsaved changes to this sheet template?")) return;
    setLayoutNotice("");
    try {
      const text = localStorage.getItem(storageKey);
      const profiles = text ? parseProfiles(text) : [];
      const index = profiles.findIndex(profile => profileKey(profile.name) === profileKey(character));
      if (index >= 0 && profiles[index].sheetTemplates?.some(template => template.name === name)) {
        profiles[index] = { ...profiles[index], activeSheetTemplate: name, sheetLayout: next.layout };
        localStorage.setItem(storageKey, serializeProfiles(profiles));
      }
    } catch (error) {
      setLayoutNotice(error instanceof Error ? error.message : "Could not remember the selected template.");
    }
    setActiveSheetTemplate(name);
    setSheetLayout(next.layout);
  };

  const deleteSheetTemplate = () => {
    if (activeSheetTemplate === "Default" ||
      !window.confirm(`Delete the ${activeSheetTemplate} sheet template?`)) return;
    try {
      const remaining = validateSheetTemplates(sheetTemplates.filter(template => template.name !== activeSheetTemplate));
      const fallback = remaining.find(template => template.name === "Default")!;
      const text = localStorage.getItem(storageKey);
      const profiles = text ? parseProfiles(text) : [];
      const index = profiles.findIndex(profile => profileKey(profile.name) === profileKey(character));
      if (index >= 0) {
        profiles[index] = { ...profiles[index], sheetLayout: fallback.layout,
          sheetTemplates: remaining, activeSheetTemplate: "Default" };
        localStorage.setItem(storageKey, serializeProfiles(profiles));
      }
      setSheetTemplates(remaining);
      setActiveSheetTemplate("Default");
      setSheetLayout(fallback.layout);
      setLayoutNotice("Sheet template deleted.");
    } catch (error) { setLayoutNotice(error instanceof Error ? error.message : "Could not delete template."); }
  };

  const saveSheetLayout = () => {
    try {
      const text = localStorage.getItem(storageKey);
      const profiles = text ? parseProfiles(text) : [];
      const key = profileKey(character);
      const index = profiles.findIndex(profile => profileKey(profile.name) === key);
      if (!key || index < 0) throw new Error("Save this character first, then save the sheet layout.");
      const layout = validateSheetLayout(sheetLayout);
      const templateName = creatingSheetTemplate ? newSheetTemplateName.trim() : activeSheetTemplate;
      if (creatingSheetTemplate && sheetTemplates.some(template => profileKey(template.name) === profileKey(templateName))) {
        throw new Error("That template name is already in use.");
      }
      const templates = validateSheetTemplates(creatingSheetTemplate
        ? [...sheetTemplates, { name: templateName, layout }]
        : sheetTemplates.map(template => template.name === templateName ? { ...template, layout } : template));
      profiles[index] = { ...profiles[index], sheetLayout: layout,
        sheetTemplates: templates, activeSheetTemplate: templateName };
      localStorage.setItem(storageKey, serializeProfiles(profiles));
      setSheetTemplates(templates);
      setActiveSheetTemplate(templateName);
      setCreatingSheetTemplate(false);
      setNewSheetTemplateName("");
      setLayoutNotice(`${templateName} template saved for ${profiles[index].name}.`);
    } catch (error) { setLayoutNotice(error instanceof Error ? error.message : "Could not save layout."); }
  };

  const exportSheetLayout = () => {
    try {
      const url = URL.createObjectURL(new Blob([serializeSheetLayout(sheetLayout)], { type: "application/json" }));
      const link = document.createElement("a"); link.href = url; link.download = "pf2e-sheet-layout.json";
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      setLayoutNotice("Sheet layout download requested.");
    } catch (error) { setLayoutNotice(error instanceof Error ? error.message : "Could not export layout."); }
  };

  const importSheetLayout = async (file?: File) => {
    if (!file) return;
    try {
      if (file.size > 100_000) throw new Error("This layout file is too large.");
      setSheetLayout(parseSheetLayout(await file.text()));
      setEditingSheetLayout(true);
      setLayoutNotice("Sheet layout imported. Save it to your character if you want to keep it.");
    } catch (error) { setLayoutNotice(error instanceof Error ? error.message : "Could not import layout."); }
    finally { if (layoutInput.current) layoutInput.current.value = ""; }
  };

  return {
    sheetLayout, sheetTemplates, activeSheetTemplate, loadProfile, savedProfile,
    creatingSheetTemplate, newSheetTemplateName, setNewSheetTemplateName,
    editingSheetLayout, layoutNotice, layoutInput, selectSheetTemplate, deleteSheetTemplate,
    saveSheetLayout, updateSheetColumn, moveSheetColumn, addBlankColumn, removeBlankColumn,
    exportSheetLayout, importSheetLayout,
    toggleEditor: () => setEditingSheetLayout(value => !value),
    beginTemplate: () => { setCreatingSheetTemplate(true); setLayoutNotice(""); },
    cancelTemplate: () => { setCreatingSheetTemplate(false); setNewSheetTemplateName(""); },
    resetLayout: () => { setSheetLayout(defaultSheetLayout()); setLayoutNotice(""); },
  };
}

export type SheetTemplates = ReturnType<typeof useSheetTemplates>;
