export function min(arr: number[]): number | undefined {
  return arr.length === 0 ? undefined : Math.min(...arr);
}
