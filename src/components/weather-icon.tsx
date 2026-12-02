import {
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Sun,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  Clear: Sun,
  "Partly cloudy": CloudSun,
  Overcast: Cloud,
  Fog: CloudFog,
  Drizzle: CloudRain,
  Rain: CloudRain,
  Showers: CloudRain,
  Snow: CloudSnow,
  "Snow showers": CloudSnow,
  Thunderstorm: CloudLightning,
};

export function WeatherIcon({ condition, className }: { condition: string; className?: string }) {
  const Icon = ICONS[condition] ?? Cloud;
  return <Icon aria-hidden="true" className={className ?? "size-5"} strokeWidth={1.75} />;
}
