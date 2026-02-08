export function zip<A, B>(a: A[], b: B[]): [A, B][] {
  return a.slice(0, b.length).map((x, i) => [x, b[i]!]);
}
