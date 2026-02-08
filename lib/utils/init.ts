export function init<T>(arr: T[]): T[] {
  return arr.length <= 1 ? [] : arr.slice(0, -1);
}
