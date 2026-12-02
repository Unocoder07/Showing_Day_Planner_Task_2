/** Open-Meteo hourly forecasts do not need a fresh call on every page view. */
export const FORECAST_TTL_MS = 3 * 60 * 60 * 1000;

export function isCacheFresh(fetchedAtIso: string, nowMs: number, ttlMs = FORECAST_TTL_MS): boolean {
  const fetchedAt = Date.parse(fetchedAtIso);
  if (Number.isNaN(fetchedAt)) return false;
  return nowMs - fetchedAt < ttlMs;
}
