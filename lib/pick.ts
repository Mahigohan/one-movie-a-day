import type { Movie } from "./tmdb";
export function choosePick(c: Movie[], o: { seen: Set<number>; w: Record<number, number>; stretch: boolean }) {
  const pool = c.filter((m) => !o.seen.has(m.id));
  if (!pool.length) return null;
  const sc = pool.map((m) => [m, (o.stretch ? -1 : 1) * m.genres.reduce((s, g) => s + (o.w[g] || 0), 0) + Math.random() * 3] as const).sort((a, b) => b[1] - a[1]);
  return sc[Math.floor(Math.random() * Math.min(5, sc.length))][0];
}
