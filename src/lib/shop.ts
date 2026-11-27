import type { ColorMode, PaperSize, PrintOptions, Sides } from "./types";

export interface PriceRule {
  paperSize: PaperSize;
  colorMode: ColorMode;
  sides: Sides;
  pricePerSidePaise: number;
}

export interface ShopConfig {
  slug: string;
  name: string;
  hoursLabel: string;
  serviceFeePaise: number;
  limits: {
    maxFiles: number;
    maxFileBytes: number;
    maxCopies: number;
  };
  priceRules: PriceRule[];
}

/**
 * Sample shop. In the real app this comes from the database (`shops`,
 * `shop_settings`, `shop_price_rules`); rates are never hardcoded per shop.
 */
export const DEMO_SHOP: ShopConfig = {
  slug: "abc-stationery",
  name: "ABC Stationery",
  hoursLabel: "Open today until 8:00 PM",
  serviceFeePaise: 200,
  limits: { maxFiles: 10, maxFileBytes: 25 * 1024 * 1024, maxCopies: 100 },
  priceRules: [
    { paperSize: "A4", colorMode: "bw", sides: "single", pricePerSidePaise: 200 },
    { paperSize: "A4", colorMode: "bw", sides: "double", pricePerSidePaise: 150 },
    { paperSize: "A4", colorMode: "color", sides: "single", pricePerSidePaise: 1000 },
    { paperSize: "A4", colorMode: "color", sides: "double", pricePerSidePaise: 800 },
    { paperSize: "A3", colorMode: "bw", sides: "single", pricePerSidePaise: 500 },
    { paperSize: "A3", colorMode: "color", sides: "single", pricePerSidePaise: 2000 },
  ],
};

export function getShop(slug: string): ShopConfig | undefined {
  return slug === DEMO_SHOP.slug ? DEMO_SHOP : undefined;
}

export const PAPER_LABEL: Record<PaperSize, string> = { A4: "A4", A3: "A3" };
export const COLOR_LABEL: Record<ColorMode, string> = {
  bw: "Black & White",
  color: "Color",
};
export const SIDES_LABEL: Record<Sides, string> = {
  single: "Single Side",
  double: "Double Side",
};

/** Options the shop supports, derived from its price rules (capability = price rule). */
export function supportedOptions(shop: ShopConfig) {
  const uniq = <T,>(xs: T[]) => [...new Set(xs)];
  return {
    paperSizes: uniq(shop.priceRules.map((r) => r.paperSize)),
    colorModes: uniq(shop.priceRules.map((r) => r.colorMode)),
    sides: uniq(shop.priceRules.map((r) => r.sides)),
  };
}

/**
 * When the customer changes one option and the resulting combination has no
 * price rule (e.g. A3 + double-sided), keep the field they just changed and
 * snap the others to the closest combination the shop does offer.
 */
export function resolveOptions(
  shop: ShopConfig,
  next: PrintOptions,
  changed: "paperSize" | "colorMode" | "sides",
): PrintOptions {
  const matches = (r: PriceRule) =>
    r.paperSize === next.paperSize && r.colorMode === next.colorMode && r.sides === next.sides;
  if (shop.priceRules.some(matches)) return next;
  const candidates = shop.priceRules.filter((r) => r[changed] === next[changed]);
  if (candidates.length === 0) return next;
  const score = (r: PriceRule) =>
    (["paperSize", "colorMode", "sides"] as const).filter((k) => r[k] === next[k]).length;
  const best = candidates.reduce((a, b) => (score(b) > score(a) ? b : a));
  return { ...next, paperSize: best.paperSize, colorMode: best.colorMode, sides: best.sides };
}
