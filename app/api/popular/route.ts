import { NextResponse } from "next/server";
import { popular } from "@/lib/tmdb";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    return NextResponse.json({ movies: await popular() }, { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } });
  } catch (e: any) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}
