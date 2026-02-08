export function parseIntSafe(s: string, radix = 10): number | null {
  const n = parseInt(s, radix);
  return Number.isNaN(n) ? null : n;
}
