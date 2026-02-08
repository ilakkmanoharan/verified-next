export function pluck<T, K extends keyof T>(arr: T[], key: K): T[K][] {
  return arr.map((x) => x[key]);
}
