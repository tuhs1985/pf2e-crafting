import { parseProfiles, profileKey, serializeProfiles, storageKey, type CharacterProfile } from "./characterProfiles";

// Read at the time of the action so an old picker or layout cannot replace newer saves.
export function readProfiles() {
  const text = localStorage.getItem(storageKey);
  return text ? parseProfiles(text) : [];
}

export function writeProfiles(profiles: CharacterProfile[]) {
  localStorage.setItem(storageKey, serializeProfiles(profiles));
}

export function findSavedProfile(name: string) {
  const profiles = readProfiles();
  const key = profileKey(name);
  const index = profiles.findIndex(profile => profileKey(profile.name) === key);
  return { profiles, index };
}

export function downloadJson(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
