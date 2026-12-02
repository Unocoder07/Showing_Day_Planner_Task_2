import { cityBySlug } from "./cities";
import type { ForecastResult } from "./forecast-result";
import { isHourlyPayload } from "./forecast";
import { openMeteoUrl } from "./open-meteo";

const WEATHER_DOWN = "We couldn't reach the weather service. Check your connection and try again.";

type CacheResponse = {
  useCache: boolean;
  forecast: ForecastResult | null;
};

export async function loadCityForecast(slug: string, force: boolean): Promise<ForecastResult> {
  const city = cityBySlug(slug);
  if (!city) {
    return { ok: false, city: { slug: "toronto", name: "Toronto" }, message: "Choose a city from the list." };
  }

  let fallback: ForecastResult | null = null;
  try {
    const params = new URLSearchParams({ city: city.slug });
    if (force) params.set("refresh", "1");
    const cached = await fetch(`/api/forecast?${params}`);
    if (cached.ok) {
      const data = (await cached.json()) as CacheResponse;
      if (data.useCache && data.forecast?.ok) return data.forecast;
      if (data.forecast?.ok) fallback = data.forecast;
    }
  } catch {
    // Keep going and ask the weather service directly.
  }

  try {
    const live = await fetch(openMeteoUrl(city), { signal: AbortSignal.timeout(8000) });
    if (!live.ok) throw new Error("Open-Meteo status");
    const payload: unknown = await live.json();
    if (!isHourlyPayload(payload)) throw new Error("Open-Meteo payload");

    const saved = await fetch("/api/forecast", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ city: city.slug, payload }),
    });
    if (!saved.ok) throw new Error("Could not read the forecast");
    const scored = (await saved.json()) as ForecastResult;
    if (!scored.ok) throw new Error("Unusable forecast");
    return scored;
  } catch {
    if (fallback?.ok) {
      return {
        ...fallback,
        source: "stale",
        warning: `The weather service is not responding. This is the last saved forecast, from ${fallback.updatedLabel}. It may be out of date.`,
      };
    }
    return {
      ok: false,
      city: { slug: city.slug, name: city.name },
      message: WEATHER_DOWN,
    };
  }
}
