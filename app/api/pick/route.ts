import { NextResponse } from "next/server";
import { GENRES, MOODS } from "@/lib/consts";
import { discover, details } from "@/lib/tmdb";
import { choosePick } from "@/lib/pick";
import { why } from "@/lib/why";
export async function POST(req: Request) {
  try {
    const b = await req.json();
    const ids = (n: string[]) => n.map((x) => GENRES[x]).filter(Boolean);
    const full = { genres: ids(b.gx || []), moodGenres: ids(MOODS[b.mood]?.g || []), dur: b.dur || [], who: b.who || [], lang: b.lang || [] };
    const w: Record<number, number> = { ...b.weights };
    const slow = b.pace?.includes("s"), fast = b.pace?.includes("f");
    ids(slow && !fast ? ["Drama", "Mystery", "Romance"] : fast && !slow ? ["Action", "Thriller", "Adventure"] : []).forEach((g) => (w[g] = (w[g] || 0) + 1.5));
    const empty = { genres: [], moodGenres: [], dur: [], who: [], lang: [] };
    const tries: [typeof full, string][] = [[full, ""], [{ ...full, moodGenres: [] }, "Nothing fit your mood with your other tags, so I set the mood aside."], [empty, "Nothing matched every tag, so this is the closest."]];
    const seen = new Set<number>(b.seen || []);
    for (const [f, note] of tries) {
      const m = choosePick(await discover(f), { seen, w, stretch: !!b.stretch });
      if (m) { const pick = await details(m.id); return NextResponse.json({ pick, why: await why(pick, b.likes || [], !!b.stretch), relaxed: note }); }
    }
    return NextResponse.json({ error: "No films left to suggest. Try different tags." }, { status: 404 });
  } catch (e: any) { return NextResponse.json({ error: e.message || "Server error" }, { status: 500 }); }
}
