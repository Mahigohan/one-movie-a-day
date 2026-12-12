import { NextResponse } from "next/server";
import { details } from "@/lib/tmdb";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "Bad film id." }, { status: 400 });
  try { return NextResponse.json({ pick: await details(id) }); }
  catch (e: any) { return NextResponse.json({ error: e.message || "Server error" }, { status: 500 }); }
}
