import { NextResponse } from "next/server";
import { GENRES, MOODS } from "@/lib/consts";
import { discover, details, recommend, localMatch, Filters } from "@/lib/tmdb";
import { choosePick } from "@/lib/pick";
export const maxDuration = 30;
export async function POST(req: Request) {
  try {
    const b = await req.json();
    const ids = (n: string[]) => n.map((x) => GENRES[x]).filter(Boolean);
    const full: Filters = { genres: ids(b.gx || []), moodGenres: ids(MOODS[b.mood]?.g || []), dur: b.dur || [], era: b.era || [], lang: b.lang || [], aud: b.aud || [] };
    const seen = new Set<number>(b.seen || []), w: Record<number, number> = { ...b.weights };
    const recsP: Promise<Map<number, { count: number; m: any }>> = (b.liked || []).length ? recommend(b.liked) : Promise.resolve(new Map());
    // If nothing matches everything, loosen the least important filters first. Language and rating are never dropped.
    const order: [keyof Filters, string][] = [["era", "era"], ["dur", "runtime"], ["moodGenres", "mood"], ["genres", "genres"]];
    const f: Filters = { ...full }, dropped: string[] = [];
    for (let i = 0; i <= order.length; i++) {
      const [dc, recs] = await Promise.all([discover(f), recsP]);
      let cands = dc;
      // Films recommended for the user's favorites join the pool when we can check them against the filters.
      if (recs.size && !f.dur.length && !f.aud.length) {
        const extra = [...recs.values()].map((e: any) => e.m).filter((m: any) => localMatch(m, f));
        cands = [...new Map([...cands, ...extra].map((m) => [m.id, m])).values()];
      }
      const m = choosePick(cands, { seen, w, boost: (id) => recs.get(id)?.count || 0 });
      if (m) return NextResponse.json({ pick: await details(m.id), relaxed: dropped.length ? `No exact match, so I loosened: ${dropped.join(", ")}.` : "" });
      const next = order.find(([k]) => (f[k] as unknown[]).length > 0);
      if (!next) break;
      (f[next[0]] as unknown[]) = [];
      dropped.push(next[1]);
    }
    return NextResponse.json({ error: "No films match those picks. Try loosening the language or the rating." }, { status: 404 });
  } catch (e: any) { return NextResponse.json({ error: e.message || "Server error" }, { status: 500 }); }
}
