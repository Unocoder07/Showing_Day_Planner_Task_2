import "server-only";
import { isHourlyPayload, type HourlyPayload } from "./forecast";
import { getSupabase } from "./supabase";

export async function readWeatherCache(
  citySlug: string,
): Promise<{ payload: HourlyPayload; fetchedAt: string } | null> {
  const supabase = getSupabase();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("weather_cache")
    .select("payload, fetched_at")
    .eq("city_slug", citySlug)
    .maybeSingle();

  if (error) {
    console.error("weather cache read failed", error.message);
    return null;
  }
  if (!data || !isHourlyPayload(data.payload) || typeof data.fetched_at !== "string") return null;

  return { payload: data.payload, fetchedAt: data.fetched_at };
}

export async function writeWeatherCache(citySlug: string, payload: HourlyPayload, fetchedAt: string): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;

  const { error } = await supabase.from("weather_cache").upsert({
    city_slug: citySlug,
    payload,
    fetched_at: fetchedAt,
  });

  if (error) console.error("weather cache write failed", error.message);
}
