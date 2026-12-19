import { useState } from "react";
import { useTimedNotice } from "./useNotice";
import { formatSummary, type CraftingInput, type ResultType } from "../utils/crafting";
import { formatSheetRow } from "../utils/sheetOutput";

export function useOutput() {
  // A generated order remains unchanged when the user edits the form.
  const [snapshot, setSnapshot] = useState({ summary: "", row: "" });
  const [mode, setMode] = useState<"summary" | "sheet">("summary");
  const [copyNotice, setCopyNotice] = useTimedNotice(2000);

  async function copy(text: string, message: string) {
    await navigator.clipboard.writeText(text);
    setCopyNotice(message);
  }

  function generate(input: CraftingInput, result: ResultType) {
    const summary = formatSummary(input, result);
    setSnapshot({ summary, row: formatSheetRow(input, result) });
    setMode("summary");
    void copy(summary, "Summary copied to clipboard!");
  }

  return {
    snapshot, mode, setMode, copyNotice, copy, generate,
    clearNotice: () => setCopyNotice(""),
    reset: () => setSnapshot({ summary: "", row: "" }),
  };
}

export type Output = ReturnType<typeof useOutput>;
