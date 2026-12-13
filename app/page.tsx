"use client";
import { useEffect, useRef, useState, CSSProperties, ReactNode } from "react";
import { GENRES, MOODS } from "@/lib/consts";
import { sb } from "@/lib/supabase";

type F = { id: number; title: string; year: number; poster: string | null; genres: number[] };
type Tags = { mood: string; gx: string[]; dur: string[]; era: string[]; lang: string[]; aud: string[] };
type Pick = F & { genreNames: string[]; runtime: number | null; lang: string; overview: string; backdrop?: string | null };
type Today = { seenUsed?: number; d: string; pick?: Pick; why?: string; relaxed?: string; stretch?: boolean; fb?: string; skips?: number; tags?: Tags };
type Hist = { id: number; title: string; genres: number[]; poster?: string | null; d: string; f: string };
type S = { entered: boolean; favs: F[]; hist: Hist[]; today: Today | null; mode: "locked" | "flex"; tasteDone?: boolean };
const E: Tags = { mood: "", gx: [], dur: [], era: [], lang: [], aud: [] };
const S0: S = { entered: false, favs: [], hist: [], today: null, mode: "locked", tasteDone: false };
const real = (f: string) => f !== "skip" && f !== "seen";
const day = () => new Date().toLocaleDateString("en-CA");
type Opt = [string, string];
const EM: Record<string, string> = { light: "😂", intense: "😱", think: "🤔", cozy: "🧸", adv: "🗺️", Action: "💥", Adventure: "🧭", Animation: "🎨", Comedy: "😄", Drama: "🎭", Family: "👨‍👩‍👧", Fantasy: "🧙", Horror: "👻", Music: "🎵", Mystery: "🕵️", Romance: "💘", "Sci-Fi": "🚀", Thriller: "😰", War: "🪖" };
const Q: [keyof Tags, string, string, string, Opt[]][] = [
  ["mood", "🎬", "What’s the vibe?", "Pick the mood you’re in.", Object.entries(MOODS).map(([k, v]) => [k, `${EM[k]} ${v.l}`] as Opt)],
  ["gx", "🎭", "Any genre calling your name?", "Pick a few, or none.", Object.keys(GENRES).map((g) => [g, `${EM[g]} ${g}`] as Opt)],
  ["dur", "⏱️", "How long can you sit?", "", [["s", "⚡ Quick bite · under 100 min"], ["m", "🍿 Regular · 100–130 min"], ["l", "🛋️ Epic · 130+ min"]]],
  ["era", "📼", "Which era?", "", [["c", "📼 Classics · before 1990"], ["k", "💿 90s & 2000s"], ["t", "📱 2010s"], ["n", "✨ Fresh · 2020+"]]],
  ["lang", "🗣️", "Language?", "Original language of the film.", [["en", "🇬🇧 English"], ["hi", "🇮🇳 Hindi"], ["ta", "🇮🇳 Tamil"], ["te", "🇮🇳 Telugu"], ["ko", "🇰🇷 Korean"], ["ja", "🇯🇵 Japanese"], ["es", "🇪🇸 Spanish"], ["fr", "🇫🇷 French"]]],
  ["aud", "🎟️", "Who’s it for?", "", [["f", "🧸 Family-friendly (G/PG)"], ["a", "🔞 Grown-ups (R)"]]],
];

const IC: Record<string, string> = { shuffle: "M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5", eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z", heart: "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.3l7.8-7.8 1-1.1a5.5 5.5 0 0 0 0-7.8z", meh: "M8 15h8M9 9h.01M15 9h.01", down: "M17 14V2M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z", tune: "M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4", arrow: "M5 12h14M12 5l7 7-7 7", spark: "M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM19 16l.7 1.8L21.5 18.5l-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z", star: "M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z" };
const Ic = ({ n, c = "" }: { n: string; c?: string }) => (
  <svg className={"ic " + c} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={IC[n]} />{n === "eye" && <circle cx="12" cy="12" r="3" />}{n === "meh" && <circle cx="12" cy="12" r="10" />}</svg>
);

const Pill = ({ id, a, b, c }: { id: string; a: string; b: string; c: string }) => (
  <svg viewBox="0 0 140 96" fill="none" aria-hidden="true"><defs><linearGradient id={id} x1="20" y1="20" x2="120" y2="80" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor={a} /><stop offset=".5" stopColor={b} /><stop offset="1" stopColor={c} /></linearGradient></defs><g transform="rotate(-24 70 48)"><rect x="22" y="26" width="96" height="44" rx="22" fill={`url(#${id})`} /><rect x="32" y="32" width="54" height="10" rx="5" fill="#fff" fillOpacity=".32" /></g></svg>
);

export default function Home() {
  const [s, setS] = useState<S>(S0), [ready, setReady] = useState(false), [synced, setSynced] = useState(false);
  const [step, setStep] = useState(0), [tags, setTags] = useState<Tags>(E), [sel, setSel] = useState<number[]>([]);
  const [pool, setPool] = useState<F[]>([]), [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [uid, setUid] = useState<string | null>(null), [rc, setRc] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const tasteDone = !!s.tasteDone || s.favs.length >= 5;
  const patch = (p: Partial<S>) => setS((x) => ({ ...x, ...p }));

  useEffect(() => {
    try { const r = localStorage.getItem("onemovie:v2"); if (r) setS({ ...S0, ...JSON.parse(r) }); } catch {}
    setReady(true);
    const c = sb(); if (!c) return;
    c.auth.getSession().then(({ data }) => setUid(data.session?.user.id ?? null));
    const { data: l } = c.auth.onAuthStateChange((_, se) => setUid(se?.user.id ?? null));
    return () => l.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    const c = sb(); if (!uid || !c) return;
    c.from("profiles").select("state").eq("user_id", uid).maybeSingle().then(({ data }) => {
      setS((x) => (data?.state?.favs?.length ? { ...S0, ...data.state, entered: true } : { ...x, entered: true }));
      setSynced(true);
    });
  }, [uid]);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem("onemovie:v2", JSON.stringify(s)); } catch {}
    const c = sb(); if (!uid || !c || !synced) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { c.from("profiles").upsert({ user_id: uid, state: s, updated_at: new Date().toISOString() }); }, 800);
  }, [s, ready, uid, synced]);
  useEffect(() => {
    if (ready && (!s.entered || !tasteDone) && !pool.length)
      fetch("/api/popular").then((r) => r.json()).then((j) => (j.movies ? setPool(j.movies) : setMsg(j.error || "Couldn’t load movies."))).catch(() => setMsg("Couldn’t load movies."));
  }, [ready, s.entered, tasteDone, pool.length]);

  const weights = () => {
    const w: Record<number, number> = {}, add = (g: number[], v: number) => g.forEach((x) => (w[x] = (w[x] || 0) + v));
    s.favs.forEach((f) => add(f.genres, 2));
    s.hist.forEach((h) => add(h.genres, ({ loved: 2, no: -2, meh: -0.5 } as Record<string, number>)[h.f] || 0));
    return w;
  };
  async function run(t: Tags, skips = 0, ex: number[] = [], seenUsed = 0) {
    if (busy) return;
    setBusy(true); setMsg("");
        try {
      const body = JSON.stringify({ ...t, weights: weights(), liked: [...s.hist.filter((h) => h.f === "loved").map((h) => h.id).reverse(), ...s.favs.map((f) => f.id)], seen: [...s.favs.map((f) => f.id), ...s.hist.map((h) => h.id), ...ex] });
      let j: any = {}, ok = false;
      for (let a = 0; a < 2 && !ok; a++) {
        try {
          const r = await fetch("/api/pick", { method: "POST", headers: { "content-type": "application/json" }, body });
          j = await r.json().catch(() => ({}));
          if (r.ok) ok = true; else if (r.status < 500) break;
        } catch { j = {}; }
      }
      if (!ok) throw new Error(j.error || "The movie service didn’t respond. Please try again.");
      patch({ today: { d: day(), pick: j.pick, relaxed: j.relaxed, tags: t, skips, seenUsed } });
      setStep(0); setTags(E);
    } catch (e: any) { setMsg(e.message || "Something went wrong."); }
    setBusy(false); window.scrollTo(0, 0);
  }
  async function signIn(p: "google" | "apple") {
    const c = sb(); if (!c) return setMsg("Sign-in isn’t configured yet. Add your Supabase keys, or continue without an account.");
    await c.auth.signInWithOAuth({ provider: p, options: { redirectTo: location.origin } });
  }
  const tog = (k: keyof Tags, v: string) => setTags((t) => k === "mood" ? { ...t, mood: t.mood === v ? "" : v } : { ...t, [k]: (t[k] as string[]).includes(v) ? (t[k] as string[]).filter((x) => x !== v) : [...(t[k] as string[]), v] });
  const streak = () => { const ds = new Set(s.hist.filter((h) => real(h.f)).map((h) => h.d)); let n = 0; const c = new Date(); if (!ds.has(day())) c.setDate(c.getDate() - 1); while (ds.has(c.toLocaleDateString("en-CA"))) { n++; c.setDate(c.getDate() - 1); } return n; };

  if (!ready) return null;
  const t = s.today && s.today.d === day() ? s.today : null;
  const sk = !s.entered ? "login" : !tasteDone ? "taste" : busy ? "busy" : !t?.pick ? (step === 0 ? "pill" : "filters") : "r" + t.pick.id;
  const shell = (children: ReactNode, foot?: ReactNode) => (<><header className="top"><div className="logo"><b>ONE MOVIE</b><i>a day</i></div><div className="film-edge" /></header><div key={sk} className="screen">{children}</div>{foot}</>);
  const lab = (l: string) => l.replace(/^[^\p{L}\p{N}]+/u, "");
  const fan: Record<string, F | undefined> = { c: pool[0], l: pool[1], r: pool[2] };

  if (!s.entered) return shell(
    <div className="grid md:grid-cols-12 gap-8 items-center py-2">
      <div className="md:col-span-7 flex flex-col gap-6 order-2 md:order-1">
        <div className="flex flex-col gap-3"><p className="kick">Tonight’s feature</p><h1>One movie.<br />Picked for you.</h1><p className="lead">Tell us your taste. Each day we choose a single film for you.</p></div>
        <div className="flex flex-col gap-2 max-w-md">
          <button className="pillb" onClick={() => signIn("google")}><b className="gl">G</b>Continue with Google</button>
          <button className="pillb" onClick={() => signIn("apple")}><b className="gl">A</b>Continue with Apple</button>
          <button className="pillb dash" onClick={() => patch({ entered: true })}>Continue without an account<Ic n="arrow" c="gold" /></button>
        </div>
        <p className="note">{msg || "Accounts are optional. Until you sign in, your picks stay on this device."}</p>
      </div>
      <div className="md:col-span-5 order-1 md:order-2" aria-hidden="true"><div className="fan">{(["l", "r", "c"] as const).map((k) => <div key={k} className={k}>{fan[k]?.poster && <img src={fan[k]!.poster!} alt="" />}</div>)}</div></div>
    </div>);

  if (!tasteDone) return shell(<>
    <p className="kick">Taste profile</p><h2>What do you love?</h2>
    <p className="lead">Pick a few favorites and we’ll look for films like them. 3 or more works best. Or skip and go straight to a pick.</p>
    {msg && <p className="note">{msg}</p>}
    <div className="posters">{pool.map((f) => { const on = sel.includes(f.id); return <button key={f.id} aria-pressed={on} className={"po" + (on ? " on" : "")} onClick={() => setSel((x) => (on ? x.filter((i) => i !== f.id) : [...x, f.id]))}>{f.poster ? <img src={f.poster} alt={f.title} loading="lazy" decoding="async" /> : f.title}</button>; })}</div>
  </>, <div className="bar"><button className="ghost" onClick={() => patch({ tasteDone: true })}>Skip</button><span>{sel.length} chosen</span><button className="cta" disabled={sel.length < 1} onClick={() => patch({ tasteDone: true, favs: [...s.favs.filter((f) => sel.includes(f.id)), ...pool.filter((f) => sel.includes(f.id) && !s.favs.some((x) => x.id === f.id))] })}>Continue<Ic n="arrow" /></button></div>);

  if (busy) return shell(<section className="center"><div className="reel" /><h2>Finding your film…</h2></section>);

  if (!t?.pick) {
    if (step === 0) return shell(<section className="center">
      <p className="kick">{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</p>
      <h1>Choose your pill.</h1>
      {msg && <p className="note">{msg}</p>}
      <div className="pills">
        <button className="pc r" onClick={() => { patch({ mode: "locked" }); setStep(1); }}><Pill id="rg" a="#FF7A6B" b="#EF4444" c="#991B1B" /><b>Red</b><small>One pick.<br />No take-backs.</small></button>
        <button className="pc b" onClick={() => { patch({ mode: "flex" }); setStep(1); }}><Pill id="bg" a="#7CB4FF" b="#3B82F6" c="#1E3A8A" /><b>Blue</b><small>Skip until<br />it feels right.</small></button>
      </div>
      <p className="note">Red: one film, no skips, no going back. Blue: skip as many times as you like. You choose again tomorrow.</p>
    </section>);
    const on = (k: keyof Tags, v: string) => (k === "mood" ? tags.mood === v : (tags[k] as string[]).includes(v));
    const n = (tags.mood ? 1 : 0) + tags.gx.length + tags.dur.length + tags.era.length + tags.lang.length + tags.aud.length;
    return shell(<div className="narrow">
      <h2>Set the scene</h2><p className="lead">Tap whatever fits tonight and skip the rest. We’ll match your picks as closely as we can.</p>
      {msg && <p className="note">{msg}</p>}
      {Q.map(([k, , title, sub, opts]) => (
        <article key={k} className="glass sec"><h3>{title}</h3>{sub && <p className="sub">{sub}</p>}
          <div className="chips">{opts.map(([v, l]) => <button key={v} aria-pressed={on(k, v)} className={"chip" + (on(k, v) ? " on" : "")} onClick={() => tog(k, v)}>{lab(l)}</button>)}</div>
        </article>
      ))}
      {s.favs.length < 3 && <button className="glass sec favl" onClick={() => { setSel(s.favs.map((f) => f.id)); patch({ tasteDone: false }); }}><Ic n="star" c="gold" /> Want closer matches? Pick favorite films<small>3 or more works best, or skip straight to a pick.</small></button>}
      {tags.mood && tags.gx.length > 0 && <p className="note">Some genres and moods don’t go hand in hand. We’ll do our best to pick the right movie.</p>}
    </div>, <>{msg && <div className="err"><span>{msg}</span><button onClick={() => run(tags)}>Try again</button></div>}<div className="bar"><button className="ghost" onClick={() => setStep(0)}>Back</button><span>{n ? `${n} picked` : "Nothing picked"}</span><button className="cta" onClick={() => run(tags)}>{n ? <>Reveal my movie<Ic n="arrow" /></> : <><Ic n="spark" />Surprise me</>}</button></div></>);
  }

  const p = t.pick, fl = s.mode === "flex", n = streak(), L: Record<string, string> = { loved: "loved", meh: "meh", no: "not for me", seen: "seen", skip: "skipped" };
  const rec = (f: string, today: Today) => ({ id: p.id, title: p.title, genres: p.genres, poster: p.poster, d: today.d, f });
  const seenLeft = fl ? 99 : 1 - (t.seenUsed || 0);
  const doSkip = (kind: "skip" | "seen") => { patch({ hist: [...s.hist, rec(kind, t)] }); run(t.tags || E, (t.skips || 0) + (kind === "skip" ? 1 : 0), [p.id], (t.seenUsed || 0) + (kind === "seen" ? 1 : 0)); };
  const shelf: Hist[] = []; const done = new Set<number>([p.id]);
  s.hist.slice().reverse().forEach((h) => { if (h.f === "skip") { if (!done.has(h.id)) { shelf.push(h); done.add(h.id); } } else done.add(h.id); });
  const swap = async (h: Hist) => {
    if (busy) return; setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/movie?id=" + h.id), j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Couldn’t load that film. Please try again.");
      patch({ hist: t.fb ? s.hist : [...s.hist, rec("skip", t)], today: { d: day(), pick: j.pick, tags: t.tags, skips: t.skips, seenUsed: t.seenUsed } });
    } catch (e: any) { setMsg(e.message || "Something went wrong."); }
    setBusy(false); window.scrollTo(0, 0);
  };
  return shell(<div className="narrow">
    <p className="kick">Tonight’s feature</p>
    <article className="ticket glass">
      <div className="tmain">{(p.backdrop || p.poster) && <picture>{p.poster && <source media="(min-width: 640px)" srcSet={p.poster} />}<img className="tposter" src={(p.backdrop || p.poster)!} alt={p.title} /></picture>}
        <div className="tb"><h1>{p.title}</h1><p className="meta">{p.year} · {p.genreNames.join(" · ")}</p>
          <div className="tags">{p.runtime && <span>{p.runtime} min</span>}<span>{p.lang === "en" ? "English" : "Subtitled"}</span></div>
          {p.overview && <p className="plot">{p.overview}</p>}</div></div>
      <div className="stub"><span>Admit one</span><span>{new Date().toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span></div>
    </article>
    {t.relaxed && <p className="note">{t.relaxed}</p>}
    {msg && <p className="note">{msg}</p>}
    {!t.fb && <div className="acts">
      {fl && <button className="pillb" onClick={() => doSkip("skip")}><Ic n="shuffle" c="gold" /><span className="sm:hidden">Another</span><span className="hidden sm:inline">Show me another</span>{t.skips ? ` (${t.skips})` : ""}</button>}
      <button className="pillb" disabled={seenLeft <= 0} onClick={() => doSkip("seen")}><Ic n="eye" c="cyan" /><span className="sm:hidden">Seen it</span><span className="hidden sm:inline">Already seen it</span></button>
    </div>}
    {!t.fb && !fl && <p className="note">{seenLeft > 0 ? "Red pill: no skips. If you’ve already seen this one, you can swap it once." : "Red pill: this is tonight’s pick. No going back."}</p>}
    {t.fb ? <p className="note">Saved. See you tomorrow.</p> : <><p className="kick sm">After you watch</p><div className="fb">{([["loved", "Loved", "Loved it", "heart"], ["meh", "Meh", "Meh", "meh"], ["no", "Pass", "Not for me", "down"]] as [string, string, string, string][]).map(([f, sh, lg, ic]) => <button key={f} className="pillb" onClick={() => patch({ today: { ...t, fb: f }, hist: [...s.hist, rec(f, t)] })}><Ic n={ic} c={f === "loved" ? "coral" : ""} /><span className="sm:hidden">{sh}</span><span className="hidden sm:inline">{lg}</span></button>)}</div></>}
    {fl && <button className="pillb dash wide" onClick={() => { if (!t.fb) patch({ hist: [...s.hist, rec("skip", t)] }); setTags(t.tags || E); patch({ today: null }); setStep(1); }}><Ic n="tune" />Change my filters</button>}
    {fl && shelf.length > 0 && <section className="shelf"><h3>Skipped earlier. Changed your mind?</h3><div className="rail">{shelf.slice(0, 8).map((h) => <button key={h.id} className="sk" title={h.title} onClick={() => swap(h)}>{h.poster ? <img src={h.poster} alt={h.title} loading="lazy" /> : <span>{h.title}</span>}</button>)}</div></section>}
    <div className="stats"><span>Streak: {n} day{n === 1 ? "" : "s"}</span><span>{s.hist.filter((h) => real(h.f)).length} picks so far</span></div>
    <div className="links">{!uid && <button className="ghost gold" onClick={() => signIn("google")}>Sign in to save</button>}
      {rc ? <span className="note">Clear your taste profile and history? <button className="ghost" onClick={() => { setS({ ...S0, entered: true, mode: s.mode }); setSel([]); setPool([]); setRc(false); }}>Yes, reset</button><button className="ghost" onClick={() => setRc(false)}>Cancel</button></span> : <button className="ghost" onClick={() => setRc(true)}>Reset taste</button>}</div>
    <ul>{s.hist.slice().reverse().slice(0, 6).map((h, i) => <li key={i}>{h.title}<span>{L[h.f]} · {h.d}</span></li>)}</ul>
  </div>);
}
