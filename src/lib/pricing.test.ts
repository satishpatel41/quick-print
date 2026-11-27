import { describe, expect, it } from "vitest";
import { computeQuote, formatINR, PricingError } from "./pricing";
import { DEMO_SHOP } from "./shop";
import type { PrintOptions } from "./types";

const base: PrintOptions = { paperSize: "A4", colorMode: "bw", sides: "single", copies: 1 };

describe("computeQuote", () => {
  it("matches the mock: 18 pages B&W single A4 = ₹36 + ₹2 fee = ₹38", () => {
    const q = computeQuote({ pages: 18, options: base }, DEMO_SHOP);
    expect(q.printChargesPaise).toBe(3600);
    expect(q.serviceFeePaise).toBe(200);
    expect(q.totalPaise).toBe(3800);
    expect(formatINR(q.totalPaise)).toBe("₹38");
  });

  it("multiplies by copies", () => {
    const q = computeQuote({ pages: 10, options: { ...base, copies: 3 } }, DEMO_SHOP);
    expect(q.printedSides).toBe(30);
    expect(q.printChargesPaise).toBe(6000);
  });

  it("uses the double-sided rate and stays an integer number of paise", () => {
    const q = computeQuote({ pages: 5, options: { ...base, sides: "double" } }, DEMO_SHOP);
    expect(q.pricePerSidePaise).toBe(150);
    expect(q.printChargesPaise).toBe(750);
    expect(Number.isInteger(q.totalPaise)).toBe(true);
  });

  it("formats non-whole rupee amounts with paise", () => {
    expect(formatINR(750)).toBe("₹7.50");
    expect(formatINR(0)).toBe("₹0");
  });

  it.each([0, -1, 1.5, Number.NaN])("rejects invalid page count %s", (pages) => {
    expect(() => computeQuote({ pages, options: base }, DEMO_SHOP)).toThrowError(PricingError);
  });

  it.each([0, -2, 1.5, DEMO_SHOP.limits.maxCopies + 1])("rejects invalid copies %s", (copies) => {
    expect(() => computeQuote({ pages: 1, options: { ...base, copies } }, DEMO_SHOP)).toThrowError(PricingError);
  });

  it("rejects combinations the shop has no price rule for (A3 double-sided)", () => {
    expect(() =>
      computeQuote({ pages: 1, options: { ...base, paperSize: "A3", sides: "double" } }, DEMO_SHOP),
    ).toThrowError(/doesn't offer/);
  });
});
