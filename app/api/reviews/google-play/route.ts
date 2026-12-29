import { NextResponse } from "next/server";
import { scrapePlayStore } from "@/lib/scrapers";
import { guardRequest } from "@/lib/api/guard";
import { validatePlayAppId } from "@/lib/scrapers/validate";

export async function GET(request: Request) {
  const guard = await guardRequest(request, "reviews");
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const appId = validatePlayAppId(searchParams.get("appId"));
  if (!appId) return NextResponse.json({ error: "Valid appId required" }, { status: 400 });

  const reviews = await scrapePlayStore(appId);
  return NextResponse.json({ reviews, total: reviews.length });
}
