"use client";
import { useEffect, useRef, useState, CSSProperties, ReactNode } from "react";
import { GENRES, MOODS } from "@/lib/consts";
import { sb } from "@/lib/supabase";

type F = { id: number; title: string; year: number; poster: string | null; genres: number[] };
type Tags = { mood: string; gx: string[]; dur: string[]; era: string[]; lang: string[]; aud: string[] };
type Pick = F & { genreNames: string[]; runtime: number | null; lang: string; overview: string };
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
    if (ready && s.entered && !tasteDone && !pool.length)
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
  const shell = (children: ReactNode, foot?: ReactNode) => (<><header className="top"><span className="logo">ONE MOVIE <i>a day</i></span></header><div className="film-edge" /><div key={sk} className="screen">{children}</div>{foot}</>);
  if (!s.entered) return shell(<section><p className="kick">Tonight’s feature</p><h1>One movie.<br />Picked for you.</h1><p className="lead">Tell us your taste. Each day we choose a single film and tell you why.</p><div className="auth"><button className="ab" onClick={() => signIn("google")}><b>G</b> Continue with Google</button><button className="ab" onClick={() => signIn("apple")}><b>A</b> Continue with Apple</button><button className="ab plain" onClick={() => patch({ entered: true })}>Continue without an account</button></div><p className="note">{msg || "Accounts are optional. Until you sign in, your picks stay on this device."}</p></section>);
  if (!tasteDone) return shell(<><h2>What do you love?</h2><p className="lead">Pick a few favorites and we’ll look for films like them. 3 or more works best. Or skip and go straight to a pick.</p>{msg && <p className="note">{msg}</p>}<div className="posters">{pool.map((f) => { const on = sel.includes(f.id); return <button key={f.id} className={"po img" + (on ? " on" : "")} style={{ "--h": f.id % 360 } as CSSProperties} onClick={() => setSel((x) => (on ? x.filter((i) => i !== f.id) : [...x, f.id]))}>{f.poster ? <img src={f.poster} alt={f.title} loading="lazy" decoding="async" /> : f.title}</button>; })}</div></>, <div className="bar"><button className="ghost" onClick={() => patch({ tasteDone: true })}>Skip for now</button><span>{sel.length} chosen</span><button className="cta" disabled={sel.length < 1} onClick={() => patch({ tasteDone: true, favs: [...s.favs.filter((f) => sel.includes(f.id)), ...pool.filter((f) => sel.includes(f.id) && !s.favs.some((x) => x.id === f.id))] })}>Continue</button></div>);
  if (busy) return shell(<section className="center"><div className="reel" /><h2>Finding your film…</h2></section>);
  if (!t?.pick) {
    if (step === 0) return shell(<section className="center"><p className="kick">{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</p><h1>Choose your pill.</h1>{msg && <p className="note">{msg}</p>}<div className="pills"><button className="pill red" onClick={() => { patch({ mode: "locked" }); setStep(1); }}><span className="cap" /><b>Red</b><small>One pick.<br />No take-backs.</small></button><button className="pill blue" onClick={() => { patch({ mode: "flex" }); setStep(1); }}><span className="cap" /><b>Blue</b><small>Skip until<br />it feels right.</small></button></div></section>, <p className="foot">Red: one film, no skips, no going back. Blue: skip as many times as you like. You choose again tomorrow.</p>);
    const on = (k: keyof Tags, v: string) => (k === "mood" ? tags.mood === v : (tags[k] as string[]).includes(v));
    const n = (tags.mood ? 1 : 0) + tags.gx.length + tags.dur.length + tags.era.length + tags.lang.length + tags.aud.length;
    return shell(<>
      <h2>Set the scene 🎬</h2><p className="lead">Tap whatever fits tonight and skip the rest. We’ll match your picks as closely as we can.</p>
      {msg && <p className="note">{msg}</p>}
      {Q.map(([k, em, title, sub, opts]) => (
        <section key={k} className={"sec c-" + k}>
          <h3><span>{em}</span> {title}</h3>{sub && <p className="sub">{sub}</p>}
          <div className={k === "mood" ? "moods" : "chips"}>{opts.map(([v, l]) => k === "mood"
            ? <button key={v} className={"mc" + (on(k, v) ? " on" : "")} onClick={() => tog(k, v)}><span className="em">{l.split(" ")[0]}</span>{l.split(" ").slice(1).join(" ")}</button>
            : <button key={v} className={"chip" + (on(k, v) ? " on" : "")} onClick={() => tog(k, v)}>{l}</button>)}</div>
        </section>
      ))}
      {s.favs.length < 3 && <button className="ghost" onClick={() => { setSel(s.favs.map((f) => f.id)); patch({ tasteDone: false }); }}>⭐ Want closer matches? Add favorite films</button>}
      {tags.mood && tags.gx.length > 0 && <p className="note">Some genres and moods don’t go hand in hand. We’ll do our best to pick the right movie.</p>}
    </>, <>{msg && <div className="err"><span>{msg}</span><button onClick={() => run(tags)}>Try again</button></div>}<div className="bar"><button className="ghost" onClick={() => setStep(0)}>Back</button><span>{n ? `${n} picked` : "Nothing picked"}</span><button className="cta" onClick={() => run(tags)}>{n ? "Reveal my movie" : "Surprise me"}</button></div></>);
  }
  const p = t.pick, fl = s.mode === "flex", n = streak(), L: Record<string, string> = { loved: "loved", meh: "meh", no: "not for me", seen: "seen", skip: "skipped" };
  const rec = (f: string, today: Today) => ({ id: p.id, title: p.title, genres: p.genres, poster: p.poster, d: today.d, f });
  const seenLeft = fl ? 99 : 1 - (t.seenUsed || 0);
  const doSkip = (kind: "skip" | "seen") => { patch({ hist: [...s.hist, rec(kind, t)] }); run(t.tags || E, (t.skips || 0) + (kind === "skip" ? 1 : 0), [p.id], (t.seenUsed || 0) + (kind === "seen" ? 1 : 0)); };
  // Films skipped earlier (not since watched, rated or marked seen) that the user can bring back tonight.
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
  return shell(<>
    <p className="kick">Tonight’s feature</p>
    <article className="ticket" style={{ "--h": p.id % 360 } as CSSProperties}>{p.poster && <img className="tposter" src={p.poster} alt={p.title} />}<div className="tb"><h1>{p.title}</h1><p className="meta">{p.year} · {p.genreNames.join(" · ")}</p><div className="chips sm">{p.runtime && <span className="chip">{p.runtime} min</span>}<span className="chip">{p.lang === "en" ? "English" : "Subtitled"}</span></div></div><div className="stub"><span>ADMIT ONE</span><span>{new Date().toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span></div></article>
    {t.relaxed && <p className="note">{t.relaxed}</p>}
    {msg && <p className="note">{msg}</p>}
    {!t.fb && <div className="acts">
      {fl && <button className="cta alt" onClick={() => doSkip("skip")}>Show me another{t.skips ? ` (${t.skips})` : ""}</button>}
      <button className="cta alt" disabled={seenLeft <= 0} onClick={() => doSkip("seen")}>Already seen it</button>
    </div>}
    {!t.fb && !fl && <p className="note">{seenLeft > 0 ? "Red pill: no skips. If you’ve already seen this one, you can swap it once." : "Red pill: this is tonight’s pick. No going back."}</p>}
    {t.fb ? <p className="note">Saved. See you tomorrow.</p> : <><p className="kick sm">After you watch</p><div className="fb">{([["loved", "Loved it"], ["meh", "Meh"], ["no", "Not for me"]] as Opt[]).map(([f, l]) => <button key={f} className="chip" onClick={() => patch({ today: { ...t, fb: f }, hist: [...s.hist, rec(f, t)] })}>{l}</button>)}</div></>}
    {fl && <button className="cta alt" onClick={() => { if (!t.fb) patch({ hist: [...s.hist, rec("skip", t)] }); setTags(t.tags || E); patch({ today: null }); setStep(1); }}>Change my filters</button>}
    {fl && shelf.length > 0 && <section className="shelf"><h3>Skipped earlier. Changed your mind?</h3><div className="rail">{shelf.slice(0, 8).map((h) => <button key={h.id} className="sk" title={h.title} onClick={() => swap(h)}>{h.poster ? <img src={h.poster} alt={h.title} loading="lazy" /> : <span>{h.title}</span>}</button>)}</div></section>}
    <div className="stats"><span>Streak: {n} day{n === 1 ? "" : "s"}</span><span>{s.hist.filter((h) => real(h.f)).length} picks so far</span></div>
    <ul>{s.hist.slice().reverse().slice(0, 6).map((h, i) => <li key={i}>{h.title}<span>{L[h.f]} · {h.d}</span></li>)}</ul>
    {!uid && <button className="ghost" onClick={() => signIn("google")}>Sign in to save your collection</button>}
    {rc ? <p className="note">Clear your taste profile and history? <button className="ghost" onClick={() => { setS({ ...S0, entered: true, mode: s.mode }); setSel([]); setPool([]); setRc(false); }}>Yes, reset</button><button className="ghost" onClick={() => setRc(false)}>Cancel</button></p> : <button className="ghost" onClick={() => setRc(true)}>Reset my taste profile</button>}
  </>);
}
