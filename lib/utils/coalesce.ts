export function coalesce<T>(...args: (T | null | undefined)[]): T | undefined {
  return args.find((x) => x != null) as T | undefined;
}
