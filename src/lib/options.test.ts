import { describe, expect, it } from "vitest";
import { normalizeIndianMobile } from "./phone";
import { DEMO_SHOP, resolveOptions, supportedOptions } from "./shop";

describe("resolveOptions", () => {
  it("keeps valid combinations unchanged", () => {
    const o = { paperSize: "A4", colorMode: "color", sides: "double", copies: 2 } as const;
    expect(resolveOptions(DEMO_SHOP, o, "colorMode")).toEqual(o);
  });

  it("keeps the changed field and snaps the rest when no rule exists", () => {
    const next = { paperSize: "A3", colorMode: "bw", sides: "double", copies: 1 } as const;
    const r = resolveOptions(DEMO_SHOP, next, "paperSize");
    expect(r.paperSize).toBe("A3");
    expect(r.sides).toBe("single");
    expect(r.colorMode).toBe("bw");
  });

  it("derives supported options from price rules", () => {
    const s = supportedOptions(DEMO_SHOP);
    expect(s.paperSizes).toEqual(["A4", "A3"]);
    expect(s.sides).toEqual(["single", "double"]);
  });
});

describe("normalizeIndianMobile", () => {
  it.each(["98765 43210", "9876543210", "+91 98765 43210", "+919876543210", "09876543210", "98765-43210"])(
    "accepts %s",
    (v) => expect(normalizeIndianMobile(v)).toBe("+91 98765 43210"),
  );
  it.each(["", "12345", "5876543210", "98765432", "abcdefghij", "+1 98765 43210"])("rejects %s", (v) =>
    expect(normalizeIndianMobile(v)).toBeNull(),
  );
});
