export function flatten<T>(arr: (T | T[])[]): T[] {
  return arr.flat() as T[];
}
