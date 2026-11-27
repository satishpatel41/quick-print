import type { OrderStatus } from "./types";

/**
 * Legal order transitions, defined in one place (CLAUDE.md #6).
 * Mirrors the table in docs/architecture.md §2.5 for the statuses the
 * prototype exercises. Payment status is tracked separately.
 */
export const TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  submitted: ["awaiting_payment", "queued", "cancelled", "failed"],
  awaiting_payment: ["paid", "cancelled"],
  paid: ["queued", "refunded", "failed", "cancelled"],
  queued: ["printing", "cancelled", "refunded"],
  printing: ["ready", "queued"],
  ready: ["collected", "cancelled"],
  collected: [],
  cancelled: [],
  refunded: [],
  failed: ["queued"],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export type Tone = "green" | "blue" | "orange" | "purple" | "gray" | "red";

/** Customer/shop-facing label for each status (docs/architecture.md §8.2). */
export function statusPresentation(status: OrderStatus): {
  label: string;
  tone: Tone;
} {
  switch (status) {
    case "submitted":
    case "awaiting_payment":
      return { label: "New", tone: "orange" };
    case "paid":
    case "queued":
      return { label: "Paid", tone: "green" };
    case "printing":
      return { label: "Printing", tone: "blue" };
    case "ready":
      return { label: "Ready", tone: "purple" };
    case "collected":
      return { label: "Collected", tone: "gray" };
    case "cancelled":
      return { label: "Cancelled", tone: "red" };
    case "refunded":
      return { label: "Refunded", tone: "gray" };
    case "failed":
      return { label: "Failed", tone: "red" };
  }
}

/** The single "next step" action staff see on an order, if any. */
export function nextStaffAction(
  status: OrderStatus,
): { to: OrderStatus; label: string } | null {
  switch (status) {
    case "submitted":
      return { to: "queued", label: "Accept Order" };
    case "queued":
      return { to: "printing", label: "Start Printing" };
    case "printing":
      return { to: "ready", label: "Mark as Ready" };
    case "ready":
      return { to: "collected", label: "Mark as Collected" };
    default:
      return null;
  }
}

/** Steps shown on the customer's status page. */
export const CUSTOMER_STEPS: { key: string; label: string; statuses: OrderStatus[] }[] = [
  { key: "placed", label: "Order placed", statuses: ["submitted", "awaiting_payment", "paid"] },
  { key: "queued", label: "In queue", statuses: ["queued"] },
  { key: "printing", label: "Printing", statuses: ["printing"] },
  { key: "ready", label: "Ready for pickup", statuses: ["ready"] },
  { key: "collected", label: "Collected", statuses: ["collected"] },
];
