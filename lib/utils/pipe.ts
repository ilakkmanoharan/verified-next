export function pipe<T>(initial: T, ...fns: ((x: T) => T)[]): T {
  return fns.reduce((acc, fn) => fn(acc), initial);
}
