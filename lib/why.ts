import type { Movie } from "./tmdb";
export async function why(pick: Movie, likes: string[], stretch: boolean): Promise<string> {
  const fallback = stretch ? "A stretch pick: outside your usual taste. Give it 20 minutes." : likes[0] ? `Because you love ${likes[0]}, this one has a similar pull.` : "A good place to start.";
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return fallback;
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || "claude-haiku-5-5", max_tokens: 120, messages: [{ role: "user", content: `In one warm, specific sentence (max 28 words), tell someone who loves ${likes.join(", ") || "great films"} why they should watch "${pick.title}" (${pick.year}) tonight. ${stretch ? "It is deliberately outside their usual taste; say so." : ""} Plot: ${pick.overview} No spoilers, no preamble.` }] }),
    });
    const j = await r.json();
    return j.content?.[0]?.text?.trim() || fallback;
  } catch { return fallback; }
}
