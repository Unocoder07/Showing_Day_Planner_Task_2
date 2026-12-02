import { NextResponse } from "next/server";
import { isCacheFresh } from "@/lib/cache-policy";
import { cityBySlug } from "@/lib/cities";
import { isHourlyPayload } from "@/lib/forecast";
import { forecastFromPayload, storeForecast } from "@/lib/load-forecast";
import { readWeatherCache } from "@/lib/weather-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const city = cityBySlug(url.searchParams.get("city") ?? "");
  if (!city) {
    return NextResponse.json({ useCache: false, forecast: null }, { status: 400 });
  }

  const cached = await readWeatherCache(city.slug);
  if (!cached) return NextResponse.json({ useCache: false, forecast: null });

  const fresh = isCacheFresh(cached.fetchedAt, Date.now());
  const refresh = url.searchParams.get("refresh") === "1";
  const forecast = forecastFromPayload(
    { slug: city.slug, name: city.name },
    cached.payload,
    cached.fetchedAt,
    fresh ? "cache" : "stale",
    null,
  );

  return NextResponse.json({ useCache: fresh && !refresh, forecast });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "That forecast could not be read." }, { status: 400 });
  }

  const record = body && typeof body === "object" ? (body as { city?: unknown; payload?: unknown }) : {};
  const city = typeof record.city === "string" ? cityBySlug(record.city) : null;
  if (!city || !isHourlyPayload(record.payload)) {
    return NextResponse.json(
      {
        ok: false,
        city: { slug: city?.slug ?? "toronto", name: city?.name ?? "Toronto" },
        message: "That forecast could not be read.",
      },
      { status: 400 },
    );
  }

  const forecast = await storeForecast(city.slug, record.payload);
  return NextResponse.json(forecast, { status: forecast.ok ? 200 : 400 });
}
