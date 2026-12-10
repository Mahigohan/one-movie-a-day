"use client";
import { useEffect, useRef, useState, CSSProperties, ReactNode } from "react";
import { GENRES, MOODS } from "@/lib/consts";
import { sb } from "@/lib/supabase";

type F = { id: number; title: string; year: number; poster: string | null; genres: number[] };
type Tags = { mood: string; gx: string[]; dur: string[]; who: string[]; lang: string[]; pace: string[] };
type Pick = F & { genreNames: string[]; runtime: number | null; lang: string; overview: string };
type Today = { d: string; pick?: Pick; why?: string; relaxed?: string; stretch?: boolean; fb?: string; skips?: number; tags?: Tags };
type Hist = { id: number; title: string; genres: number[]; d: string; f: string };
type S = { entered: boolean; favs: F[]; hist: Hist[]; today: Today | null; mode: "locked" | "flex" };
const E: Tags = { mood: "", gx: [], dur: [], who: [], lang: [], pace: [] };
const S0: S = { entered: false, favs: [], hist: [], today: null, mode: "locked" };
const day = () => new Date().toLocaleDateString("en-CA");
type Opt = [string, string];
const Q: [keyof Tags, string, Opt[]][] = [
  ["mood", "How are you feeling tonight?", Object.entries(MOODS).map(([k, v]) => [k, v.l] as Opt)],
  ["gx", "Any genres in mind?", Object.keys(GENRES).map((g) => [g, g] as Opt)],
  ["dur", "How much time do you have?", [["s", "Under 100 min"], ["m", "100–130 min"], ["l", "Over 130 min"]]],
  ["who", "Who’s watching?", [["o", "Just me"], ["p", "Partner"], ["g", "Friends"], ["k", "Family"]]],
  ["lang", "Language?", [["e", "English"], ["x", "Subtitled"]]],
  ["pace", "What pace?", [["s", "Slow burn"], ["f", "Fast and gripping"]]],
];
const shell = (children: ReactNode, foot?: ReactNode) => (<><header className="top"><span className="logo">ONE MOVIE <i>a day</i></span></header><div className="film-edge" />{children}{foot}</>);

export default function Home() {
  const [s, setS] = useState<S>(S0), [ready, setReady] = useState(false), [synced, setSynced] = useState(false);
  const [step, setStep] = useState(0), [tags, setTags] = useState<Tags>(E), [sel, setSel] = useState<number[]>([]);
  const [pool, setPool] = useState<F[]>([]), [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [uid, setUid] = useState<string | null>(null), [rc, setRc] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();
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
    if (ready && s.entered && s.favs.length < 5 && !pool.length)
      fetch("/api/popular").then((r) => r.json()).then((j) => (j.movies ? setPool(j.movies) : setMsg(j.error || "Couldn’t load movies."))).catch(() => setMsg("Couldn’t load movies."));
  }, [ready, s.entered, s.favs.length, pool.length]);

  const weights = () => {
    const w: Record<number, number> = {}, add = (g: number[], v: number) => g.forEach((x) => (w[x] = (w[x] || 0) + v));
    s.favs.forEach((f) => add(f.genres, 2));
    s.hist.forEach((h) => add(h.genres, ({ loved: 2, no: -2, meh: -0.5 } as Record<string, number>)[h.f] || 0));
    return w;
  };
  async function run(t: Tags, skips = 0, ex: number[] = []) {
    if (busy) return;
    setBusy(true); setMsg("");
    const hn = s.hist.filter((h) => h.f !== "skip").length, stretch = hn > 0 && (hn + 1) % 5 === 0;
    try {
      const r = await fetch("/api/pick", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...t, likes: s.favs.slice(0, 4).map((f) => f.title), weights: weights(), seen: [...s.favs.map((f) => f.id), ...s.hist.map((h) => h.id), ...ex], stretch }) });
      const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "The movie service didn’t respond. Please try again.");
      patch({ today: { d: day(), pick: j.pick, why: j.why, relaxed: j.relaxed, stretch, tags: t, skips } });
      setStep(0); setTags(E);
    } catch (e: any) { setMsg(e.message || "Something went wrong."); }
    setBusy(false); window.scrollTo(0, 0);
  }
  async function signIn(p: "google" | "apple") {
    const c = sb(); if (!c) return setMsg("Sign-in isn’t configured yet. Add your Supabase keys, or continue without an account.");
    await c.auth.signInWithOAuth({ provider: p, options: { redirectTo: location.origin } });
  }
  const tog = (k: keyof Tags, v: string) => setTags((t) => k === "mood" ? { ...t, mood: t.mood === v ? "" : v } : { ...t, [k]: (t[k] as string[]).includes(v) ? (t[k] as string[]).filter((x) => x !== v) : [...(t[k] as string[]), v] });
  const streak = () => { const ds = new Set(s.hist.filter((h) => h.f !== "skip").map((h) => h.d)); let n = 0; const c = new Date(); if (!ds.has(day())) c.setDate(c.getDate() - 1); while (ds.has(c.toLocaleDateString("en-CA"))) { n++; c.setDate(c.getDate() - 1); } return n; };

  if (!ready) return null;
  const t = s.today && s.today.d === day() ? s.today : null;
  if (!s.entered) return shell(<section><p className="kick">Tonight’s feature</p><h1>One movie.<br />Picked for you.</h1><p className="lead">Tell us your taste. Each day we choose a single film and tell you why.</p><div className="auth"><button className="ab" onClick={() => signIn("google")}><b>G</b> Continue with Google</button><button className="ab" onClick={() => signIn("apple")}><b>A</b> Continue with Apple</button><button className="ab plain" onClick={() => patch({ entered: true })}>Continue without an account</button></div><p className="note">{msg || "Accounts are optional. Until you sign in, your picks stay on this device."}</p></section>);
  if (s.favs.length < 5) return shell(<><h2>What do you love?</h2><p className="lead">Pick at least 5 films.</p>{msg && <p className="note">{msg}</p>}<div className="posters">{pool.map((f) => { const on = sel.includes(f.id); return <button key={f.id} className={"po img" + (on ? " on" : "")} style={{ "--h": f.id % 360 } as CSSProperties} onClick={() => setSel((x) => (on ? x.filter((i) => i !== f.id) : [...x, f.id]))}>{f.poster ? <img src={f.poster} alt={f.title} /> : f.title}</button>; })}</div></>, <div className="bar"><span>{sel.length} of 5 chosen</span><button className="cta" disabled={sel.length < 5} onClick={() => patch({ favs: pool.filter((f) => sel.includes(f.id)) })}>Continue</button></div>);
  if (busy) return shell(<section className="center"><h2>Finding your film…</h2></section>);
  if (!t?.pick) {
    if (step === 0) return shell(<section className="center"><p className="kick">{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</p><h1>Choose your pill.</h1>{msg && <p className="note">{msg}</p>}<div className="pills"><button className="pill red" onClick={() => { patch({ mode: "locked" }); setStep(1); }}><span className="cap" /><b>Red</b><small>One pick.<br />No take-backs.</small></button><button className="pill blue" onClick={() => { patch({ mode: "flex" }); setStep(1); }}><span className="cap" /><b>Blue</b><small>Skip until<br />it feels right.</small></button></div></section>, <p className="foot">Red: one film, no skips, no going back. Blue: skip as many times as you like. You choose again tomorrow.</p>);
    const [k, title, opts] = Q[step - 1], on = (v: string) => (k === "mood" ? tags.mood === v : (tags[k] as string[]).includes(v));
    return shell(<><div className="dots">{Q.map((_, i) => <i key={i} className={"d" + (i < step ? " on" : "")} />)}</div><h2>{title}</h2><p className="lead">Optional. Tap what fits, or skip.</p><div className="chips">{opts.map(([v, l]) => <button key={v} className={"chip" + (on(v) ? " on" : "")} onClick={() => tog(k, v)}>{l}</button>)}</div>{k === "gx" && (tags.mood || tags.gx.length > 0) && <p className="note">Some genres and moods don’t go hand in hand. We’ll do our best to pick the right movie.</p>}{msg && <p className="note">{msg}</p>}</>, <div className="bar"><button className="ghost" onClick={() => setStep(step - 1)}>Back</button><button className="ghost" onClick={() => run(tags)}>Pick for me now</button><button className="cta" onClick={() => (step === Q.length ? run(tags) : (setStep(step + 1), window.scrollTo(0, 0)))}>{step === Q.length ? "Reveal my movie" : "Next"}</button></div>);
  }
  const p = t.pick, fl = s.mode === "flex", n = streak(), L: Record<string, string> = { loved: "loved", meh: "meh", no: "not for me", seen: "seen", skip: "skipped" };
  const rec = (f: string, today: Today) => ({ id: p.id, title: p.title, genres: p.genres, d: today.d, f });
  return shell(<>
    <p className="kick">Tonight’s feature</p>
    <article className="ticket" style={{ "--h": p.id % 360 } as CSSProperties}>{p.poster && <img className="tposter" src={p.poster} alt={p.title} />}<div className="tb">{t.stretch && <em className="tag">Stretch pick</em>}<h1>{p.title}</h1><p className="meta">{p.year} · {p.genreNames.join(" · ")}</p><div className="chips sm">{p.runtime && <span className="chip">{p.runtime} min</span>}<span className="chip">{p.lang === "en" ? "English" : "Subtitled"}</span></div></div><div className="stub"><span>ADMIT ONE</span><span>{new Date().toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span></div></article>
    <div className="why">{[t.relaxed, t.why].filter(Boolean).join(" ")}</div>
    {fl && !t.fb && <button className="cta alt" onClick={() => { patch({ hist: [...s.hist, rec("skip", t)] }); run(t.tags || E, (t.skips || 0) + 1, [p.id]); }}>Not this one, show me another{t.skips ? ` (${t.skips})` : ""}</button>}
    {t.fb ? <p className="note">Saved. See you tomorrow.</p> : <><p className="kick sm">After you watch</p><div className="fb">{([["loved", "Loved it"], ["meh", "Meh"], ["no", "Not for me"], ["seen", "Already seen"]] as Opt[]).map(([f, l]) => <button key={f} className="chip" onClick={() => patch({ today: { ...t, fb: f }, hist: [...s.hist, rec(f, t)] })}>{l}</button>)}</div></>}
    {fl ? <button className="ghost" onClick={() => { if (!t.fb) patch({ hist: [...s.hist, rec("skip", t)] }); patch({ today: null }); setStep(0); }}>Start over with new tags</button> : <p className="note">Red pill: this is tonight’s pick. No going back.</p>}
    <div className="stats"><span>Streak: {n} day{n === 1 ? "" : "s"}</span><span>{s.hist.filter((h) => h.f !== "skip").length} picks so far</span></div>
    <ul>{s.hist.slice().reverse().slice(0, 6).map((h, i) => <li key={i}>{h.title}<span>{L[h.f]} · {h.d}</span></li>)}</ul>
    {!uid && <button className="ghost" onClick={() => signIn("google")}>Sign in to save your collection</button>}
    {rc ? <p className="note">Clear your taste profile and history? <button className="ghost" onClick={() => { setS({ ...S0, entered: true, mode: s.mode }); setSel([]); setPool([]); setRc(false); }}>Yes, reset</button><button className="ghost" onClick={() => setRc(false)}>Cancel</button></p> : <button className="ghost" onClick={() => setRc(true)}>Reset my taste profile</button>}
  </>);
}
