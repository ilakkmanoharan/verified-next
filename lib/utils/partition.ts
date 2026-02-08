export function partition<T>(arr: T[], pred: (x: T) => boolean): [T[], T[]] {
  const a: T[] = [];
  const b: T[] = [];
  for (const x of arr) (pred(x) ? a : b).push(x);
  return [a, b];
}
