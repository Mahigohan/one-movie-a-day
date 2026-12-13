import { GENRES } from "./consts";
const API = "https://api.themoviedb.org/3", IMG = "https://image.tmdb.org/t/p";
export type Movie = { id: number; title: string; year: number; genres: number[]; poster: string | null; lang: string; overview: string; runtime: number | null; genreNames: string[]; rating: number; backdrop: string | null };
export type Filters = { genres: number[]; moodGenres: number[]; dur: string[]; era: string[]; lang: string[]; aud: string[] };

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
  return { id: r.id, title: r.title, year: +String(r.release_date || "0").slice(0, 4), genres, poster: r.poster_path ? `${IMG}/w500${r.poster_path}` : null, lang: r.original_language, overview: r.overview || "", runtime: r.runtime ?? null, genreNames: names(genres), rating: r.vote_average ?? 0, backdrop: r.backdrop_path ? `${IMG}/w780${r.backdrop_path}` : null };
};
export async function popular() {
  const pages = await Promise.all([1, 2, 3].map((page) => tmdb("/movie/top_rated", { page }, 604800)));
  return pages.flatMap((p) => p.results.map(toMovie)).filter((m: Movie) => m.poster).map((m: Movie) => ({ ...m, poster: m.poster!.replace("/w500/", "/w342/") })); // smaller posters: this list only feeds the taste grid
}
export async function details(id: number) { return toMovie(await tmdb(`/movie/${id}`, {}, 604800)); }
export async function discover(f: Filters): Promise<Movie[]> {
  const g = f.genres.length ? f.genres : f.moodGenres;
  const D: Record<string, [number, number]> = { s: [0, 99], m: [100, 130], l: [131, 400] };
  const E: Record<string, [number, number]> = { c: [1900, 1989], k: [1990, 2009], t: [2010, 2019], n: [2020, 2100] };
  const dr = f.dur.map((d) => D[d]).filter(Boolean), er = f.era.map((e) => E[e]).filter(Boolean);
  const foreign = f.lang.some((l) => l !== "en");
  const p: Record<string, string | number> = { sort_by: "popularity.desc", "vote_count.gte": foreign ? 200 : 1000, "vote_average.gte": 6.5, include_adult: "false" };
  if (g.length) p.with_genres = g.join("|");
  if (dr.length) { p["with_runtime.gte"] = Math.min(...dr.map((r) => r[0])); p["with_runtime.lte"] = Math.max(...dr.map((r) => r[1])); }
  if (er.length) { p["primary_release_date.gte"] = `${Math.min(...er.map((r) => r[0]))}-01-01`; p["primary_release_date.lte"] = `${Math.max(...er.map((r) => r[1]))}-12-31`; }
  const kid = f.aud.includes("f"), adult = f.aud.includes("a");
  if (kid !== adult) { p.certification_country = "US"; if (kid) p["certification.lte"] = "PG"; else p["certification.gte"] = "R"; }
  const lists = await Promise.all((f.lang.length ? f.lang : [""]).map(async (code) => {
    const q = code ? { ...p, with_original_language: code } : p;
    const rp = 2 + Math.floor(Math.random() * 7);
    const [first, more] = await Promise.all([tmdb("/discover/movie", { ...q, page: 1 }), tmdb("/discover/movie", { ...q, page: rp }).catch(() => ({ results: [] }))]);
    return [...first.results, ...(more.results || [])];
  }));
  const all: Movie[] = lists.flat().map(toMovie);
  const both = f.genres.length > 0 && f.moodGenres.length > 0;
  return [...new Map(all.map((m) => [m.id, m])).values()].filter((m) => !both || m.genres.some((i) => f.moodGenres.includes(i)));
}

// Films that TMDB recommends for each liked film, with a count of how many liked films recommend each one.
export async function recommend(ids: number[]) {
  const lists = await Promise.all(ids.slice(0, 8).map((id) => tmdb(`/movie/${id}/recommendations`, { page: 1 }, 604800).catch(() => ({ results: [] }))));
  const out = new Map<number, { count: number; m: Movie }>();
  for (const l of lists) for (const r of l.results || []) {
    const m = toMovie(r), e = out.get(m.id);
    if (e) e.count++; else out.set(m.id, { count: 1, m });
  }
  return out;
}
// Can this film be checked against the filters using only the data a list result carries? (No runtime or rating-certificate data.)
export function localMatch(m: Movie, f: Filters) {
  const E: Record<string, [number, number]> = { c: [1900, 1989], k: [1990, 2009], t: [2010, 2019], n: [2020, 2100] };
  const er = f.era.map((e) => E[e]).filter(Boolean);
  return m.rating >= 6.5
    && (!f.genres.length || m.genres.some((i) => f.genres.includes(i)))
    && (!f.moodGenres.length || m.genres.some((i) => f.moodGenres.includes(i)))
    && (!f.lang.length || f.lang.includes(m.lang))
    && (!er.length || er.some(([a, b]) => m.year >= a && m.year <= b));
}
