export function max(arr: number[]): number | undefined {
  return arr.length === 0 ? undefined : Math.max(...arr);
}
