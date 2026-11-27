import type { ShopConfig } from "./shop";
import type { PrintOptions } from "./types";

export interface Quote {
  pages: number;
  copies: number;
  printedSides: number;
  pricePerSidePaise: number;
  printChargesPaise: number;
  serviceFeePaise: number;
  totalPaise: number;
}

export class PricingError extends Error {
  constructor(
    public readonly code: "no_pages" | "invalid_copies" | "unsupported_options",
    message: string,
  ) {
    super(message);
    this.name = "PricingError";
  }
}

/**
 * Pure quote computation. All money is integer paise, so there is no rounding.
 * Prototype note: the browser computes this for display only; the real server
 * recomputes from inspected page counts and is authoritative (CLAUDE.md #4).
 */
export function computeQuote(
  input: { pages: number; options: PrintOptions },
  shop: ShopConfig,
): Quote {
  const { pages, options } = input;
  if (!Number.isInteger(pages) || pages < 1) {
    throw new PricingError("no_pages", "Add at least one page to print.");
  }
  if (
    !Number.isInteger(options.copies) ||
    options.copies < 1 ||
    options.copies > shop.limits.maxCopies
  ) {
    throw new PricingError(
      "invalid_copies",
      `Copies must be between 1 and ${shop.limits.maxCopies}.`,
    );
  }
  const rule = shop.priceRules.find(
    (r) =>
      r.paperSize === options.paperSize &&
      r.colorMode === options.colorMode &&
      r.sides === options.sides,
  );
  if (!rule) {
    throw new PricingError(
      "unsupported_options",
      "This shop doesn't offer that combination of options.",
    );
  }
  const printedSides = pages * options.copies; // 1-up layout only for now
  const printChargesPaise = printedSides * rule.pricePerSidePaise;
  const serviceFeePaise = shop.serviceFeePaise;
  return {
    pages,
    copies: options.copies,
    printedSides,
    pricePerSidePaise: rule.pricePerSidePaise,
    printChargesPaise,
    serviceFeePaise,
    totalPaise: printChargesPaise + serviceFeePaise,
  };
}

export function formatINR(paise: number): string {
  const rupees = paise / 100;
  return `₹${Number.isInteger(rupees) ? rupees : rupees.toFixed(2)}`;
}
