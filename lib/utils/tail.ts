export function tail<T>(arr: T[]): T[] {
  return arr.length <= 1 ? [] : arr.slice(1);
}
