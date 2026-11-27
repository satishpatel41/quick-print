"use client";

import { useSyncExternalStore } from "react";
import { canTransition } from "./order-status";
import { computeQuote } from "./pricing";
import { DEMO_SHOP } from "./shop";
import type {
  FileMeta,
  OrderRecord,
  OrderStatus,
  PrintOptions,
} from "./types";

/* ------------------------------------------------------------------ */
/* Tiny external store (no dependency). Optional localStorage sync so  */
/* the shop tab sees orders placed in the customer tab.                */
/* ------------------------------------------------------------------ */

function createStore<T>(
  initial: T,
  opts: { key?: string; validate?: (v: unknown) => v is T } = {},
) {
  let state = initial;
  let loaded = false;
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((l) => l());

  const parse = (raw: string | null): T => {
    if (!raw) return initial;
    try {
      const v: unknown = JSON.parse(raw);
      return opts.validate ? (opts.validate(v) ? v : initial) : (v as T);
    } catch {
      return initial;
    }
  };

  const load = () => {
    if (loaded || typeof window === "undefined") return;
    loaded = true;
    if (!opts.key) return;
    try {
      state = parse(window.localStorage.getItem(opts.key));
    } catch {
      /* storage unavailable (private mode etc.): keep in-memory state */
    }
  };

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      const onStorage = (e: StorageEvent) => {
        if (opts.key && e.key === opts.key) {
          state = parse(e.newValue);
          notify();
        }
      };
      window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", onStorage);
      };
    },
    getSnapshot() {
      load();
      return state;
    },
    getServerSnapshot() {
      return initial;
    },
    set(updater: (prev: T) => T) {
      load();
      state = updater(state);
      if (opts.key) {
        try {
          window.localStorage.setItem(opts.key, JSON.stringify(state));
        } catch {
          /* ignore quota/availability errors */
        }
      }
      notify();
    },
  };
}

function useStore<T>(store: ReturnType<typeof createStore<T>>): T {
  return useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot,
  );
}

/* ------------------------------------------------------------------ */
/* Seed data                                                           */
/* ------------------------------------------------------------------ */

export const SAMPLE_FILES: FileMeta[] = [
  { id: "sample-1", name: "Maths Assignment.pdf", kind: "pdf", pages: 10, sizeBytes: 1_200_000, sample: "text" },
  { id: "sample-2", name: "Class Notes.jpg", kind: "image", pages: 1, sizeBytes: 840_000, sample: "note" },
  { id: "sample-3", name: "Science Project Slides.pdf", kind: "pdf", pages: 7, sizeBytes: 3_400_000, sample: "slides" },
];

export const DEFAULT_OPTIONS: PrintOptions = {
  paperSize: "A4",
  colorMode: "bw",
  sides: "single",
  copies: 1,
};

function seedOrder(
  number: number,
  pages: number,
  copies: number,
  status: OrderStatus,
  phone: string,
  minutesAgo: number,
  files?: FileMeta[],
): OrderRecord {
  const options = { ...DEFAULT_OPTIONS, copies };
  const q = computeQuote({ pages, options }, DEMO_SHOP);
  return {
    ref: `QP-${number}`,
    number,
    customerPhone: phone,
    files: files ?? [
      { id: `seed-${number}`, name: `Document-${number}.pdf`, kind: "pdf", pages, sizeBytes: pages * 90_000 },
    ],
    pages,
    options,
    printChargesPaise: q.printChargesPaise,
    serviceFeePaise: q.serviceFeePaise,
    totalPaise: q.totalPaise,
    status,
    paymentStatus: status === "submitted" ? "pending" : "paid",
    createdAt: new Date(Date.now() - minutesAgo * 60_000).toISOString(),
  };
}

const SEED_ORDERS: OrderRecord[] = [
  seedOrder(1025, 18, 1, "queued", "+91 98765 43210", 4, SAMPLE_FILES),
  seedOrder(1024, 32, 2, "printing", "+91 98123 45678", 12),
  seedOrder(1023, 24, 1, "submitted", "+91 99887 76655", 20),
  seedOrder(1022, 12, 1, "queued", "+91 97654 32109", 35),
  seedOrder(1021, 8, 1, "ready", "+91 91234 56780", 50),
];

/* ------------------------------------------------------------------ */
/* Orders store (persisted)                                            */
/* ------------------------------------------------------------------ */

interface OrdersState {
  orders: OrderRecord[];
  acceptingOrders: boolean;
}

const INITIAL_ORDERS: OrdersState = {
  orders: SEED_ORDERS,
  acceptingOrders: true,
};

function isOrdersState(v: unknown): v is OrdersState {
  return (
    typeof v === "object" &&
    v !== null &&
    Array.isArray((v as OrdersState).orders) &&
    typeof (v as OrdersState).acceptingOrders === "boolean"
  );
}

const ordersStore = createStore<OrdersState>(INITIAL_ORDERS, {
  key: "quickprint.prototype.orders.v1",
  validate: isOrdersState,
});

const noopSubscribe = () => () => {};
/** False during SSR/hydration, true afterwards: lets views show a loading state instead of flashing seed data. */
export function useHydrated(): boolean {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

export function useOrdersState(): OrdersState {
  return useStore(ordersStore);
}

export function useOrder(ref: string): OrderRecord | undefined {
  return useOrdersState().orders.find((o) => o.ref === ref);
}

export type TransitionResult =
  | { ok: true }
  | { ok: false; reason: "not_found" | "invalid_transition" };

export function transitionOrder(ref: string, to: OrderStatus): TransitionResult {
  const current = ordersStore.getSnapshot().orders.find((o) => o.ref === ref);
  if (!current) return { ok: false, reason: "not_found" };
  if (!canTransition(current.status, to)) {
    return { ok: false, reason: "invalid_transition" };
  }
  ordersStore.set((s) => ({
    ...s,
    orders: s.orders.map((o) =>
      o.ref === ref
        ? { ...o, status: to, paymentStatus: to === "collected" ? "paid" : o.paymentStatus }
        : o,
    ),
  }));
  return { ok: true };
}

export function setAcceptingOrders(accepting: boolean) {
  ordersStore.set((s) => ({ ...s, acceptingOrders: accepting }));
}

export function resetPrototypeData() {
  ordersStore.set(() => INITIAL_ORDERS);
}

/* ------------------------------------------------------------------ */
/* Draft store (in-memory customer basket)                             */
/* ------------------------------------------------------------------ */

export interface DraftState {
  files: FileMeta[];
  previews: Record<string, string>; // fileId -> object URL (images only)
  options: PrintOptions;
  phone: string;
  name: string;
}

const INITIAL_DRAFT: DraftState = {
  files: SAMPLE_FILES,
  previews: {},
  options: DEFAULT_OPTIONS,
  phone: "",
  name: "",
};

const draftStore = createStore<DraftState>(INITIAL_DRAFT);

export function useDraft(): DraftState {
  return useStore(draftStore);
}

export function addDraftFiles(files: FileMeta[], previews: Record<string, string>) {
  draftStore.set((d) => ({
    ...d,
    files: [...d.files, ...files],
    previews: { ...d.previews, ...previews },
  }));
}

export function removeDraftFile(id: string) {
  draftStore.set((d) => {
    const url = d.previews[id];
    if (url) URL.revokeObjectURL(url);
    const { [id]: _removed, ...previews } = d.previews;
    void _removed;
    return { ...d, files: d.files.filter((f) => f.id !== id), previews };
  });
}

export function loadSampleFiles() {
  draftStore.set((d) => ({ ...d, files: SAMPLE_FILES, previews: {} }));
}

export function setDraftOptions(patch: Partial<PrintOptions>) {
  draftStore.set((d) => ({ ...d, options: { ...d.options, ...patch } }));
}

export function setDraftContact(patch: Partial<Pick<DraftState, "phone" | "name">>) {
  draftStore.set((d) => ({ ...d, ...patch }));
}

export type PlaceOrderResult =
  | { ok: true; order: OrderRecord }
  | { ok: false; message: string };

/**
 * Prototype order placement. Payment is simulated; the real flow creates the
 * order server-side from a stored quote with an idempotency key (§2.4).
 */
export function placeDraftOrder(): PlaceOrderResult {
  const draft = draftStore.getSnapshot();
  const state = ordersStore.getSnapshot();
  if (!state.acceptingOrders) {
    return { ok: false, message: "The shop isn't accepting orders right now." };
  }
  const pages = draft.files.reduce((n, f) => n + f.pages, 0);
  let quote;
  try {
    quote = computeQuote({ pages, options: draft.options }, DEMO_SHOP);
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Couldn't price this order." };
  }
  const number = Math.max(1020, ...state.orders.map((o) => o.number)) + 1;
  const order: OrderRecord = {
    ref: `QP-${number}`,
    number,
    customerName: draft.name.trim() || undefined,
    customerPhone: draft.phone.trim(),
    files: draft.files,
    pages,
    options: draft.options,
    printChargesPaise: quote.printChargesPaise,
    serviceFeePaise: quote.serviceFeePaise,
    totalPaise: quote.totalPaise,
    status: "queued",
    paymentStatus: "paid",
    createdAt: new Date().toISOString(),
  };
  ordersStore.set((s) => ({ ...s, orders: [order, ...s.orders] }));
  draftStore.set((d) => {
    Object.values(d.previews).forEach((u) => URL.revokeObjectURL(u));
    return { ...INITIAL_DRAFT, files: [], options: d.options };
  });
  return { ok: true, order };
}
