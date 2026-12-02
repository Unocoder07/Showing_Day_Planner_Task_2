import type { CitySlug } from "./cities";
import type { ForecastBody } from "./forecast";

export type ForecastResult =
  | (ForecastBody & {
      ok: true;
      city: { slug: CitySlug; name: string };
      fetchedAt: string;
      updatedLabel: string;
      source: "cache" | "live" | "stale";
      warning: string | null;
    })
  | {
      ok: false;
      city: { slug: CitySlug; name: string };
      message: string;
    };
