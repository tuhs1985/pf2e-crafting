import { useEffect, useState } from "react";
import {
  BATCH_STORAGE_KEY, nextOrderDefaults, orderConflicts, parseBatch, replaceOrder,
  type BatchOrder, type BatchSession,
} from "../utils/batchOrders";
import { initialOrder, newOrder, type OrderForm } from "../utils/orderForm";
import type { CraftingInput } from "../utils/crafting";

function readBatch() {
  try {
    const saved = localStorage.getItem(BATCH_STORAGE_KEY);
    return { session: saved ? parseBatch(saved) : null, error: "" };
  } catch {
    return { session: null, error: "The saved batch could not be loaded. Start a new batch to replace it." };
  }
}

export function useOrderSession(resetOutput: () => void) {
  // Hydrate before the first persistence effect, including in React Strict Mode.
  const [{ session, error }] = useState(readBatch);
  const [form, setForm] = useState(() => session?.draft ?? initialOrder());
  const [active, setActive] = useState(!!session);
  const [orders, setOrders] = useState<BatchOrder[]>(session?.orders ?? []);
  const [editingId, setEditingId] = useState(session?.editingId ?? null);
  const [beforeEdit, setBeforeEdit] = useState(session?.beforeEdit);
  const [pending, setPending] = useState<BatchOrder | null>(null);
  const [notice, setNotice] = useState(error);

  useEffect(() => {
    if (!active) return;
    const saved: BatchSession = { version: 1, orders, draft: form, editingId, beforeEdit };
    try {
      localStorage.setItem(BATCH_STORAGE_KEY, JSON.stringify(saved));
    } catch {
      setNotice("Browser storage is unavailable or full. Keep this tab open until you copy your batch.");
    }
  }, [active, orders, form, editingId, beforeEdit]);

  function updateOrder(patch: Partial<OrderForm>) {
    setForm(current => ({ ...current, ...patch }));
  }

  function start() {
    setActive(true);
    setNotice("");
    resetOutput();
  }

  function finishEdit(next: OrderForm) {
    setForm(next);
    setEditingId(null);
    setBeforeEdit(undefined);
    setPending(null);
  }

  function accept(order: BatchOrder, overlapAllowed: boolean) {
    if (!overlapAllowed && orderConflicts(order, orders).length) {
      setPending(order);
      return;
    }
    const nextOrders = replaceOrder(orders, { ...order, overlapAllowed });
    setOrders(nextOrders);
    finishEdit(beforeEdit ?? newOrder(form, nextOrderDefaults(nextOrders, order.form)));
    setNotice("");
  }

  function submit(input: CraftingInput) {
    if (orders.length >= 100 && !editingId) {
      setNotice("This batch is full (100 orders). Copy it and start a new batch.");
      return;
    }
    accept({
      id: editingId ?? crypto.randomUUID(), input: structuredClone(input),
      form: structuredClone(form), overlapAllowed: false,
    }, false);
  }

  function edit(order: BatchOrder) {
    if (editingId && editingId !== order.id && !window.confirm("Discard the current unsaved order edits?")) return;
    if (!editingId) setBeforeEdit(form);
    setForm(order.form);
    setEditingId(order.id);
    setPending(null);
    setNotice("");
    document.getElementById("item-name")?.focus();
  }

  function cancelEdit() {
    finishEdit(beforeEdit ?? newOrder(form));
  }

  function remove(order: BatchOrder) {
    if (!window.confirm(`Remove ${order.input.itemName} from this batch?`)) return;
    setOrders(current => current.filter(existing => existing.id !== order.id));
    if (editingId === order.id) cancelEdit();
    setPending(null);
  }

  function clear() {
    if (!window.confirm("Clear this batch and its saved draft?")) return;
    try {
      localStorage.removeItem(BATCH_STORAGE_KEY);
      setNotice("");
    } catch {
      setNotice("The batch was cleared from this tab, but browser storage could not be cleared.");
    }
    setActive(false);
    setOrders([]);
    finishEdit(newOrder(form));
    resetOutput();
  }

  return {
    orderForm: form, updateOrder, restoredCharacter: session?.draft.character,
    batch: {
      active, orders, editingId, pending, notice, setNotice, start, submit, edit, cancelEdit, remove, clear,
      dismissOverlap: () => setPending(null),
      allowOverlap: () => { if (pending) accept(pending, true); },
    },
  };
}

export type BatchControls = ReturnType<typeof useOrderSession>["batch"];
