import { describe, expect, it } from "vitest";
import { canTransition, nextStaffAction, statusPresentation, TRANSITIONS } from "./order-status";
import type { OrderStatus } from "./types";

const ALL = Object.keys(TRANSITIONS) as OrderStatus[];

describe("order state machine", () => {
  it("allows the happy path queued → printing → ready → collected", () => {
    expect(canTransition("queued", "printing")).toBe(true);
    expect(canTransition("printing", "ready")).toBe(true);
    expect(canTransition("ready", "collected")).toBe(true);
  });

  it("does not allow skipping steps", () => {
    expect(canTransition("queued", "ready")).toBe(false);
    expect(canTransition("queued", "collected")).toBe(false);
    expect(canTransition("submitted", "printing")).toBe(false);
  });

  it("terminal states have no exits", () => {
    for (const s of ["collected", "cancelled", "refunded"] as const) {
      expect(TRANSITIONS[s]).toHaveLength(0);
    }
  });

  it("never transitions to itself", () => {
    for (const s of ALL) expect(canTransition(s, s)).toBe(false);
  });

  it("only references known statuses", () => {
    for (const s of ALL) for (const t of TRANSITIONS[s]) expect(ALL).toContain(t);
  });

  it("every staff next-action is a legal transition", () => {
    for (const s of ALL) {
      const a = nextStaffAction(s);
      if (a) expect(canTransition(s, a.to)).toBe(true);
    }
  });

  it("gives every status a label", () => {
    for (const s of ALL) expect(statusPresentation(s).label).not.toBe("");
  });
});
