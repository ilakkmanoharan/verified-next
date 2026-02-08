export function sample<T>(arr: T[], n: number): T[] {
  const copy = [...arr];
  const out: T[] = [];
  for (let i = 0; i < n && copy.length > 0; i++) {
    const j = Math.floor(Math.random() * copy.length);
    out.push(copy[j]!);
    copy.splice(j, 1);
  }
  return out;
}
