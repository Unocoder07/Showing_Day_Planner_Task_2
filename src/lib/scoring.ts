export type HourSample = {
  temperatureC: number | null;
  precipProbability: number | null;
  precipMm: number | null;
  weatherCode: number | null;
  windKmh: number | null;
  cloudCover: number | null;
};

export type Band = "excellent" | "good" | "fair" | "poor" | "bad";

export const BAND_LABEL: Record<Band, string> = {
  excellent: "Excellent",
  good: "Good",
  fair: "Fair",
  poor: "Poor",
  bad: "Bad",
};

export type SlotScore = {
  score: number;
  band: Band;
  summary: string;
  temperatureC: number | null;
  precipProbability: number | null;
  windKmh: number | null;
  condition: string;
};

type Condition = {
  label: string;
  severity: number;
};

export function bandFor(score: number): Band {
  if (score >= 85) return "excellent";
  if (score >= 70) return "good";
  if (score >= 50) return "fair";
  if (score >= 30) return "poor";
  return "bad";
}

/**
 * A booked showing is flagged when it is no longer a reasonable time,
 * or when the score has fallen by 20 or more points since booking.
 */
export function forecastTurnedBad(bookedScore: number, currentScore: number): boolean {
  const droppedSharply = bookedScore - currentScore >= 20;
  const crossedIntoPoor = bookedScore >= 50 && currentScore < 50;
  return droppedSharply || crossedIntoPoor;
}

export function conditionFromCode(code: number): Condition {
  if (code === 0) return { label: "Clear", severity: 0 };
  if (code === 1 || code === 2) return { label: "Partly cloudy", severity: 1 };
  if (code === 3) return { label: "Overcast", severity: 2 };
  if (code === 45 || code === 48) return { label: "Fog", severity: 5 };
  if (code >= 51 && code <= 57) return { label: "Drizzle", severity: 6 };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    return { label: code >= 80 ? "Showers" : "Rain", severity: 8 };
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return { label: code >= 85 ? "Snow showers" : "Snow", severity: 8 };
  }
  if (code >= 95) return { label: "Thunderstorm", severity: 10 };
  return { label: "Mixed", severity: 4 };
}

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function numbers(values: (number | null)[]): number[] {
  return values.filter((value): value is number => value != null && Number.isFinite(value));
}

function windPhrase(meanWind: number | null): string | null {
  if (meanWind == null) return null;
  if (meanWind < 15) return "light wind";
  if (meanWind < 30) return "breezy";
  return "strong wind";
}

function joinLead(lead: string, tail: string): string {
  return tail ? `${lead} and ${tail}` : lead;
}

export function scoreSlot(hours: HourSample[]): SlotScore | null {
  const temps = numbers(hours.map((hour) => hour.temperatureC));
  const winds = numbers(hours.map((hour) => hour.windKmh));
  const clouds = numbers(hours.map((hour) => hour.cloudCover));
  const pops = numbers(hours.map((hour) => hour.precipProbability));
  const precips = numbers(hours.map((hour) => hour.precipMm));
  const codes = numbers(hours.map((hour) => hour.weatherCode));

  if (temps.length === 0 && codes.length === 0) return null;

  const meanTemp = average(temps);
  const meanWind = average(winds);
  const meanCloud = average(clouds);
  const maxPop = pops.length > 0 ? Math.max(...pops) : null;
  const sumPrecip = precips.length > 0 ? precips.reduce((sum, value) => sum + value, 0) : null;
  const worst =
    codes.length > 0
      ? codes.map(conditionFromCode).sort((left, right) => right.severity - left.severity)[0]
      : null;

  let precipPenalty = 0;
  if (maxPop != null) {
    if (maxPop >= 71) precipPenalty += 55;
    else if (maxPop >= 51) precipPenalty += 40;
    else if (maxPop >= 31) precipPenalty += 25;
    else if (maxPop >= 16) precipPenalty += 10;
  }
  if (sumPrecip != null) {
    if (sumPrecip > 4) precipPenalty += 25;
    else if (sumPrecip > 1) precipPenalty += 15;
    else if (sumPrecip > 0.2) precipPenalty += 8;
  }
  if (worst) {
    if (worst.label === "Snow" || worst.label === "Snow showers") precipPenalty += 25;
    else if (worst.severity >= 8) precipPenalty += 15;
    else if (worst.label === "Fog") precipPenalty += 10;
    else if (worst.label === "Drizzle") precipPenalty += 8;
    else if (worst.label === "Overcast") precipPenalty += 4;
  }
  // Rain, chance, and weather code describe the same storm. Cap that stack,
  // then let thunderstorms fall further so they rank last.
  precipPenalty = Math.min(62, precipPenalty);
  if (worst?.label === "Thunderstorm") precipPenalty += 12;

  let comfortPenalty = 0;
  if (meanTemp != null) {
    if (meanTemp < -5 || meanTemp > 33) comfortPenalty += 35;
    else if (meanTemp < 2 || meanTemp > 30) comfortPenalty += 24;
    else if (meanTemp < 8 || meanTemp > 26) comfortPenalty += 16;
    else if (meanTemp < 12 || meanTemp > 22) comfortPenalty += 16;
  }
  if (meanWind != null) {
    if (meanWind > 40) comfortPenalty += 28;
    else if (meanWind > 25) comfortPenalty += 16;
    else if (meanWind >= 15) comfortPenalty += 6;
  }
  if (meanCloud != null) {
    if (meanCloud > 70) comfortPenalty += 8;
    else if (meanCloud >= 40) comfortPenalty += 3;
  }

  const score = Math.max(0, Math.min(100, Math.round(100 - precipPenalty - comfortPenalty)));
  const temperatureC = meanTemp == null ? null : Math.round(meanTemp);
  const wind = windPhrase(meanWind);
  const tail = [temperatureC == null ? null : `${temperatureC}°C`, wind].filter(Boolean).join(", ");
  const wet =
    (maxPop != null && maxPop >= 30) ||
    (sumPrecip != null && sumPrecip > 0.2) ||
    (worst != null && worst.severity >= 6);

  let summary: string;
  if (!worst || (!wet && (worst.label === "Clear" || worst.label === "Partly cloudy"))) {
    const lead = !worst || worst.label === "Clear" ? "Dry" : worst.label;
    summary = joinLead(lead, tail);
  } else {
    const percent = maxPop != null && maxPop >= 30 ? Math.round(maxPop) : null;
    const label = worst?.label ?? "Mixed";
    const lead =
      percent == null
        ? label
        : worst && worst.severity < 6
          ? `${label}, rain likely (${percent}%)`
          : `${label} likely (${percent}%)`;
    summary = joinLead(lead, tail);
  }

  return {
    score,
    band: bandFor(score),
    summary,
    temperatureC,
    precipProbability: maxPop == null ? null : Math.round(maxPop),
    windKmh: meanWind == null ? null : Math.round(meanWind),
    condition: worst?.label ?? "Unknown",
  };
}
