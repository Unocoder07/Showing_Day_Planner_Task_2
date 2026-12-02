export const CITIES = [
  { slug: "brampton", name: "Brampton", latitude: 43.7315, longitude: -79.7624 },
  { slug: "mississauga", name: "Mississauga", latitude: 43.589, longitude: -79.6441 },
  { slug: "toronto", name: "Toronto", latitude: 43.6532, longitude: -79.3832 },
  { slug: "vaughan", name: "Vaughan", latitude: 43.8361, longitude: -79.4983 },
  { slug: "oakville", name: "Oakville", latitude: 43.4675, longitude: -79.6877 },
  { slug: "milton", name: "Milton", latitude: 43.5183, longitude: -79.8774 },
] as const;

export const CITY_SLUGS = ["brampton", "mississauga", "toronto", "vaughan", "oakville", "milton"] as const;

export type CitySlug = (typeof CITIES)[number]["slug"];
export type City = (typeof CITIES)[number];

export const DEFAULT_CITY: CitySlug = "toronto";

export function cityBySlug(slug: string): City | null {
  return CITIES.find((city) => city.slug === slug) ?? null;
}
