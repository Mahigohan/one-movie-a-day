import type { Movie } from "./tmdb";
// Every film passed in already matches the user's filters. Rank by quality, boost films that TMDB recommends for the user's favorites,
// add a small taste nudge, then pick randomly from the top 12.
export function choosePick(c: Movie[], o: { seen: Set<number>; w: Record<number, number>; boost?: (id: number) => number }) {
  const pool = c.filter((m) => !o.seen.has(m.id));
  if (!pool.length) return null;
  const sc = pool.map((m) => [m, 0.6 * m.rating + 2.5 * Math.min(3, o.boost?.(m.id) || 0) + 0.3 * m.genres.reduce((s, g) => s + (o.w[g] || 0), 0) + Math.random() * 3] as const).sort((a, b) => b[1] - a[1]);
  return sc[Math.floor(Math.random() * Math.min(12, sc.length))][0];
}
