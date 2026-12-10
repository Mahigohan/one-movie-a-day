import { GENRES } from "./consts";
const API = "https://api.themoviedb.org/3", IMG = "https://image.tmdb.org/t/p";
export type Movie = { id: number; title: string; year: number; genres: number[]; poster: string | null; lang: string; overview: string; runtime: number | null; genreNames: string[] };
export type Filters = { genres: number[]; moodGenres: number[]; dur: string[]; who: string[]; lang: string[] };

const mem = new Map<string, { t: number; v: any }>();
async function tmdb(path: string, params: Record<string, string | number> = {}, ttl = 86400) {
  const key = path + JSON.stringify(params), hit = mem.get(key);
  if (hit && Date.now() - hit.t < ttl * 1000) return hit.v;
  const u = new URL(API + path);
  u.searchParams.set("api_key", process.env.TMDB_API_KEY || "");
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, String(v));
  let last = 0;
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch(u, { next: { revalidate: ttl } });
      if (r.ok) {
        const v = await r.json();
        if (mem.size > 500) mem.delete(mem.keys().next().value as string);
        mem.set(key, { t: Date.now(), v });
        return v;
      }
      last = r.status;
    } catch {}
  }
  throw new Error(last === 401 ? "TMDB rejected the API key. Check TMDB_API_KEY." : "TMDB didn’t respond. Please try again.");
}
const names = (ids: number[]) => Object.keys(GENRES).filter((n) => ids.includes(GENRES[n]));
const toMovie = (r: any): Movie => {
  const genres: number[] = r.genre_ids ?? r.genres?.map((g: any) => g.id) ?? [];
  return { id: r.id, title: r.title, year: +String(r.release_date || "0").slice(0, 4), genres, poster: r.poster_path ? `${IMG}/w500${r.poster_path}` : null, lang: r.original_language, overview: r.overview || "", runtime: r.runtime ?? null, genreNames: names(genres) };
};
export async function popular() {
  const pages = await Promise.all([1, 2, 3].map((page) => tmdb("/movie/top_rated", { page }, 604800)));
  return pages.flatMap((p) => p.results.map(toMovie)).filter((m: Movie) => m.poster);
}
export async function details(id: number) { return toMovie(await tmdb(`/movie/${id}`, {}, 604800)); }
export async function discover(f: Filters): Promise<Movie[]> {
  const g = f.genres.length ? f.genres : f.moodGenres;
  const R: Record<string, [number, number]> = { s: [0, 99], m: [100, 130], l: [131, 400] };
  const rs = f.dur.map((d) => R[d]).filter(Boolean);
  const p: Record<string, string | number> = { sort_by: "popularity.desc", "vote_count.gte": 1500, "vote_average.gte": 6.8, include_adult: "false" };
  if (g.length) p.with_genres = g.join("|");
  if (rs.length) { p["with_runtime.gte"] = Math.min(...rs.map((r) => r[0])); p["with_runtime.lte"] = Math.max(...rs.map((r) => r[1])); }
  if (f.who.includes("k")) { p.certification_country = "US"; p["certification.lte"] = "PG"; }
  const pages = [1, 2, 3, 4, 5, 6].sort(() => Math.random() - 0.5).slice(0, 2);
  const res = await Promise.all(pages.map((page) => tmdb("/discover/movie", { ...p, page })));
  const both = f.genres.length > 0 && f.moodGenres.length > 0, e = f.lang.includes("e"), x = f.lang.includes("x");
  return res.flatMap((r) => r.results.map(toMovie)).filter((m: Movie) => (!both || m.genres.some((i) => f.moodGenres.includes(i))) && (e === x || (e ? m.lang === "en" : m.lang !== "en")));
}
