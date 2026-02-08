export function defaultTo<T>(value: T | null | undefined, fallback: T): T {
  return value != null ? value : fallback;
}
