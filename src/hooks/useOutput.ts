import { useState } from "react";
import { useTimedNotice } from "./useNotice";
import { type CraftingInput, type ResultType } from "../utils/crafting";
import {captureOrder, type SubmittedOrder} from "../utils/outputFields";
import {renderSummary, type SummaryLayout} from "../utils/summaryLayout";

export function useOutput() {
  // A generated order remains unchanged when the user edits the form.
  const [snapshot, setSnapshot] = useState<SubmittedOrder | null>(null);
  const [mode, setMode] = useState<"summary" | "sheet">("summary");
  const [copyNotice, setCopyNotice] = useTimedNotice(2000);

  async function copy(text: string, message: string) {
    await navigator.clipboard.writeText(text);
    setCopyNotice(message);
  }

  function generate(input: CraftingInput, result: ResultType, layout: SummaryLayout) {
    const order = captureOrder(input,result);
    const summary = renderSummary(order,layout);
    setSnapshot(order);
    setMode("summary");
    if (summary.trim()) void copy(summary, "Summary copied to clipboard!")
      .catch(()=>setCopyNotice("Could not copy. Select the summary to copy manually."));
  }

  return {
    snapshot, mode, setMode, copyNotice, copy, generate,
    clearNotice: () => setCopyNotice(""),
    reset: () => setSnapshot(null),
  };
}

export type Output = ReturnType<typeof useOutput>;
