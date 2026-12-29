import { NextResponse } from "next/server";
import { scrapeReddit } from "@/lib/scrapers";
import { guardRequest } from "@/lib/api/guard";
import { validateCompanyName } from "@/lib/scrapers/validate";

export async function GET(request: Request) {
  const guard = await guardRequest(request, "reviews");
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const companyName = validateCompanyName(searchParams.get("companyName"));
  if (!companyName) return NextResponse.json({ error: "Valid companyName required" }, { status: 400 });

  const reviews = await scrapeReddit(companyName);
  return NextResponse.json({ reviews, total: reviews.length });
}
