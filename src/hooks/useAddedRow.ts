import { useRef } from "react";

// A newly applied row has no previous Edit button for the native dialog to restore.
export function useAddedRow() {
  const list=useRef<HTMLFieldSetElement>(null);
  function focusAdded() {
    requestAnimationFrame(()=>{
      const buttons=list.current?.querySelectorAll<HTMLButtonElement>(":scope > .design-row > button.row-title");
      buttons?.[buttons.length-1]?.focus();
    });
  }
  return {list,focusAdded};
}
