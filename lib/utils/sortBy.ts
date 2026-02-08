export function sortBy<T>(arr: T[], key: (x: T) => number | string): T[] {
  return [...arr].sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
}
