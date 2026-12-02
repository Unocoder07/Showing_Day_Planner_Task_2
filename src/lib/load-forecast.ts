import "server-only";
import { cityBySlug, type CitySlug } from "./cities";
import { isCacheFresh } from "./cache-policy";
import { buildForecastView, isHourlyPayload, type HourlyPayload } from "./forecast";
import type { ForecastResult } from "./forecast-result";
import { formatTorontoClock, getTorontoNow } from "./time";
import { readWeatherCache, writeWeatherCache } from "./weather-store";

export type { ForecastResult };

export function forecastFromPayload(
  city: { slug: CitySlug; name: string },
  payload: HourlyPayload,
  fetchedAt: string,
  source: "cache" | "live" | "stale",
  warning: string | null,
): ForecastResult {
  return {
    ok: true,
    city,
    fetchedAt,
    updatedLabel: formatTorontoClock(fetchedAt),
    source,
    warning,
    ...buildForecastView(payload, getTorontoNow()),
  };
}

export async function loadCachedForecast(slug: string): Promise<ForecastResult> {
  const city = cityBySlug(slug);
  if (!city) {
    return { ok: false, city: { slug: "toronto", name: "Toronto" }, message: "Choose a city from the list." };
  }

  const identity = { slug: city.slug, name: city.name };
  const cached = await readWeatherCache(city.slug);
  if (!cached || !isHourlyPayload(cached.payload)) {
    return { ok: false, city: identity, message: "No saved forecast for this city yet." };
  }

  const fresh = isCacheFresh(cached.fetchedAt, Date.now());
  const warning = fresh
    ? null
    : `This is the last saved forecast, from ${formatTorontoClock(cached.fetchedAt)}. It may be out of date.`;

  return forecastFromPayload(identity, cached.payload, cached.fetchedAt, fresh ? "cache" : "stale", warning);
}

export async function storeForecast(slug: string, payload: HourlyPayload): Promise<ForecastResult> {
  const city = cityBySlug(slug);
  if (!city) {
    return { ok: false, city: { slug: "toronto", name: "Toronto" }, message: "Choose a city from the list." };
  }
  if (payload.hourly.time.length < 24 || payload.hourly.time.length > 24 * 8) {
    return { ok: false, city: { slug: city.slug, name: city.name }, message: "That forecast could not be read." };
  }

  const fetchedAt = new Date().toISOString();
  await writeWeatherCache(city.slug, payload, fetchedAt);
  return forecastFromPayload({ slug: city.slug, name: city.name }, payload, fetchedAt, "live", null);
}
