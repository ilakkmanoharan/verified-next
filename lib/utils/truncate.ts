export function truncate(s: string, len: number): string {
  return s.length <= len ? s : s.slice(0, len) + "...";
}
