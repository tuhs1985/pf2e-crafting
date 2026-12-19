import { useEffect, useRef, useState } from "react";
import { calculateEndDate, formatSummary, type CraftingInput, type ResultType } from "../utils/crafting";
import { formatSheetRow } from "../utils/sheetOutput";

export function useOutput() {
  // A generated order remains unchanged when the user edits the form.
  const [snapshot, setSnapshot] = useState({ summary: "", row: "" });
  const [mode, setMode] = useState<"summary" | "sheet">("summary");
  const [copyNotice, setCopyNotice] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current !== null) clearTimeout(timer.current);
  }, []);

  async function copy(text: string, message: string) {
    await navigator.clipboard.writeText(text);
    if (timer.current !== null) clearTimeout(timer.current);
    setCopyNotice(message);
    timer.current = setTimeout(() => setCopyNotice(""), 2000);
  }

  function generate(input: CraftingInput, result: ResultType) {
    const endDate = calculateEndDate(input.startDate, input.setupDays, input.additionalDays);
    const summary = formatSummary(input, result, endDate);
    setSnapshot({ summary, row: formatSheetRow(input, result, endDate) });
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
