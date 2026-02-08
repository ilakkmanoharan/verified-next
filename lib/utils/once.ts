export function once<T>(fn: () => T): () => T {
  let value: T | undefined;
  return () => {
    if (value === undefined) value = fn();
    return value;
  };
}
