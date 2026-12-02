import { describe, expect, it } from "vitest";
import { isCacheFresh, FORECAST_TTL_MS } from "./cache-policy";
import { buildForecastView, isHourlyPayload, type HourlyPayload } from "./forecast";
import { forecastTurnedBad, scoreSlot, type HourSample } from "./scoring";
import { formatDayLabel, isSlotPast } from "./time";
import { showingInputSchema } from "./validation";

function sample(overrides: Partial<HourSample> = {}): HourSample {
  return {
    temperatureC: 18,
    precipProbability: 0,
    precipMm: 0,
    weatherCode: 0,
    windKmh: 8,
    cloudCover: 10,
    ...overrides,
  };
}

function week(days: { date: string; at: (hour: number) => Partial<HourSample> }[]): HourlyPayload {
  const time: string[] = [];
  const temperature_2m: (number | null)[] = [];
  const precipitation_probability: (number | null)[] = [];
  const precipitation: (number | null)[] = [];
  const weather_code: (number | null)[] = [];
  const wind_speed_10m: (number | null)[] = [];
  const cloud_cover: (number | null)[] = [];

  for (const day of days) {
    for (let hour = 0; hour < 24; hour += 1) {
      const hourSample = sample(day.at(hour));
      time.push(`${day.date}T${String(hour).padStart(2, "0")}:00`);
      temperature_2m.push(hourSample.temperatureC);
      precipitation_probability.push(hourSample.precipProbability);
      precipitation.push(hourSample.precipMm);
      weather_code.push(hourSample.weatherCode);
      wind_speed_10m.push(hourSample.windKmh);
      cloud_cover.push(hourSample.cloudCover);
    }
  }

  return {
    hourly: {
      time,
      temperature_2m,
      precipitation_probability,
      precipitation,
      weather_code,
      wind_speed_10m,
      cloud_cover,
    },
  };
}

describe("scoreSlot", () => {
  it("calls a dry, mild, calm slot excellent", () => {
    const scored = scoreSlot([sample(), sample()]);
    expect(scored).toMatchObject({
      score: 100,
      band: "excellent",
      summary: "Dry and 18°C, light wind",
    });
  });

  it("ranks storms below rain and rain below a dry slot", () => {
    const dry = scoreSlot([sample(), sample()])!;
    const rain = scoreSlot([
      sample({ temperatureC: 8, precipProbability: 80, precipMm: 1.2, weatherCode: 63, windKmh: 18, cloudCover: 90 }),
      sample({ temperatureC: 8, precipProbability: 75, precipMm: 1.2, weatherCode: 63, windKmh: 18, cloudCover: 90 }),
    ])!;
    const storm = scoreSlot([
      sample({ temperatureC: 8, precipProbability: 80, precipMm: 1.2, weatherCode: 95, windKmh: 18, cloudCover: 90 }),
      sample({ temperatureC: 8, precipProbability: 75, precipMm: 1.2, weatherCode: 95, windKmh: 18, cloudCover: 90 }),
    ])!;

    expect(rain.score).toBeLessThan(dry.score);
    expect(storm.score).toBeLessThan(rain.score);
    expect(rain.band === "poor" || rain.band === "bad").toBe(true);
    expect(rain.summary).toContain("Rain likely");
  });
});

describe("forecastTurnedBad", () => {
  it("flags a sharp drop or a fall into a poor score", () => {
    expect(forecastTurnedBad(90, 80)).toBe(false);
    expect(forecastTurnedBad(90, 70)).toBe(true);
    expect(forecastTurnedBad(60, 45)).toBe(true);
    expect(forecastTurnedBad(40, 35)).toBe(false);
  });
});

describe("Toronto schedule", () => {
  it("treats a slot as past only after it ends", () => {
    const now = { date: "2026-12-01", hour: 14 };
    expect(isSlotPast("2026-12-01", 12, now)).toBe(true);
    expect(isSlotPast("2026-12-01", 16, now)).toBe(false);
    expect(isSlotPast("2026-12-02", 12, now)).toBe(false);
  });

  it("labels 1 Dec 2026 as Tuesday in Toronto", () => {
    expect(formatDayLabel("2026-12-01").label).toBe("Tue, Dec 1");
  });
});

describe("buildForecastView", () => {
  it("ranks a dry day ahead of a wet day and hides past slots", () => {
    const payload = week([
      {
        date: "2026-12-01",
        at: () => ({}),
      },
      {
        date: "2026-12-02",
        at: (hour) =>
          hour >= 10 && hour <= 17
            ? { precipProbability: 80, precipMm: 1.5, weatherCode: 63, cloudCover: 95, temperatureC: 7 }
            : {},
      },
    ]);

    const view = buildForecastView(payload, { date: "2026-12-01", hour: 14 });
    expect(view.best?.date).toBe("2026-12-01");
    expect(view.best?.summary).toBe("Dry and 18°C, light wind");
    expect(view.rankedDays.map((day) => day.date)).toEqual(["2026-12-01", "2026-12-02"]);

    const today = view.days[0];
    expect(today.slots.find((slot) => slot.id === "10-12")?.past).toBe(true);
    expect(today.rankedSlots.map((slot) => slot.id)).toEqual(["14-16", "16-18"]);
  });

  it("rejects a payload that is missing hourly arrays", () => {
    expect(isHourlyPayload({ hourly: { time: ["2026-12-01T10:00"] } })).toBe(false);
  });
});

describe("cache policy", () => {
  it("keeps a forecast for three hours", () => {
    const now = Date.parse("2026-11-30T15:00:00.000Z");
    expect(isCacheFresh(new Date(now - FORECAST_TTL_MS + 1000).toISOString(), now)).toBe(true);
    expect(isCacheFresh(new Date(now - FORECAST_TTL_MS).toISOString(), now)).toBe(false);
    expect(isCacheFresh("not-a-date", now)).toBe(false);
  });
});

describe("showing input", () => {
  it("asks for an address in plain language", () => {
    const parsed = showingInputSchema.safeParse({
      propertyAddress: "  ",
      citySlug: "toronto",
      showingDate: "2026-12-01",
      timeSlot: "10-12",
      agentName: "Alex",
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.issues.some((issue) => issue.message.includes("property address"))).toBe(true);
    }
  });
});
