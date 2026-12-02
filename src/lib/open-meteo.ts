import { type City } from "./cities";
import { isHourlyPayload, type HourlyPayload } from "./forecast";

const HOURLY = [
  "temperature_2m",
  "precipitation_probability",
  "precipitation",
  "weather_code",
  "wind_speed_10m",
  "cloud_cover",
].join(",");

export function openMeteoUrl(city: City): string {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", String(city.latitude));
  url.searchParams.set("longitude", String(city.longitude));
  url.searchParams.set("hourly", HOURLY);
  url.searchParams.set("timezone", "America/Toronto");
  url.searchParams.set("forecast_days", "7");
  url.searchParams.set("wind_speed_unit", "kmh");
  return url.toString();
}

export async function fetchOpenMeteo(city: City): Promise<HourlyPayload> {
  const response = await fetch(openMeteoUrl(city), {
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    throw new Error(`Open-Meteo responded ${response.status}`);
  }

  const json: unknown = await response.json();
  if (!isHourlyPayload(json)) {
    throw new Error("Open-Meteo payload was not usable");
  }

  return json;
}
