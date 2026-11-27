/** Accepts 10-digit Indian mobiles, optionally prefixed with +91 / 91 / 0. */
export function normalizeIndianMobile(input: string): string | null {
  const digits = input.replace(/[\s-]/g, "");
  const m = digits.match(/^(?:\+?91|0)?([6-9]\d{9})$/);
  return m ? `+91 ${m[1].slice(0, 5)} ${m[1].slice(5)}` : null;
}
