import { NextResponse } from "next/server";
import { scrapeAppStore } from "@/lib/scrapers";
import { guardRequest } from "@/lib/api/guard";
import { validateAppStoreId, validateCompanyName } from "@/lib/scrapers/validate";

export async function GET(request: Request) {
  const guard = await guardRequest(request, "reviews");
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const rawId   = searchParams.get("appId");
  const rawName = searchParams.get("appName");

  if (!rawId && !rawName) {
    return NextResponse.json({ error: "appId or appName required" }, { status: 400 });
  }
  const appId   = rawId   ? validateAppStoreId(rawId)    : undefined;
  const appName = rawName ? validateCompanyName(rawName) : undefined;
  if (appId === null)   return NextResponse.json({ error: "Invalid appId" },   { status: 400 });
  if (appName === null) return NextResponse.json({ error: "Invalid appName" }, { status: 400 });

  const reviews = await scrapeAppStore(appId, appName);
  return NextResponse.json({ reviews, total: reviews.length });
}
