export function roundTo(n: number, digits: number): number {
  const d = 10 ** digits;
  return Math.round(n * d) / d;
}
