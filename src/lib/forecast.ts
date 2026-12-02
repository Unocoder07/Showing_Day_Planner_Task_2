import { scoreSlot, type Band, type HourSample } from "./scoring";
import { TIME_SLOTS, type TimeSlotId } from "./slots";
import { formatDayLabel, isSlotPast, type TorontoNow } from "./time";

export type HourlyPayload = {
  hourly: {
    time: string[];
    temperature_2m: (number | null)[];
    precipitation_probability: (number | null)[];
    precipitation: (number | null)[];
    weather_code: (number | null)[];
    wind_speed_10m: (number | null)[];
    cloud_cover: (number | null)[];
  };
};

export type SlotView = {
  id: TimeSlotId;
  label: string;
  startHour: number;
  endHour: number;
  past: boolean;
  score: number | null;
  band: Band | null;
  summary: string;
  temperatureC: number | null;
  precipProbability: number | null;
  windKmh: number | null;
  condition: string;
};

export type DayView = {
  date: string;
  weekday: string;
  monthDay: string;
  dateLabel: string;
  highC: number | null;
  precipProbability: number | null;
  condition: string;
  chip: string;
  slots: SlotView[];
  rankedSlots: SlotView[];
};

export type RankedDay = {
  date: string;
  dateLabel: string;
  score: number;
  band: Band;
  summary: string;
};

export type RankedSlot = {
  date: string;
  dateLabel: string;
  slotId: TimeSlotId;
  slotLabel: string;
  score: number;
  band: Band;
  summary: string;
};

export type ForecastBody = {
  days: DayView[];
  rankedDays: RankedDay[];
  rankedSlots: RankedSlot[];
  best: RankedSlot | null;
};

const HOURLY_KEYS = [
  "temperature_2m",
  "precipitation_probability",
  "precipitation",
  "weather_code",
  "wind_speed_10m",
  "cloud_cover",
] as const;

function isNumberList(value: unknown): value is (number | null)[] {
  return Array.isArray(value) && value.every((item) => item == null || typeof item === "number");
}

export function isHourlyPayload(value: unknown): value is HourlyPayload {
  if (!value || typeof value !== "object") return false;
  const hourly = (value as { hourly?: unknown }).hourly;
  if (!hourly || typeof hourly !== "object") return false;
  const record = hourly as Record<string, unknown>;
  const time = record.time;
  if (!Array.isArray(time) || !time.every((item) => typeof item === "string")) return false;
  return HOURLY_KEYS.every((key) => isNumberList(record[key]) && record[key].length === time.length);
}

type HourPoint = {
  date: string;
  hour: number;
  sample: HourSample;
};

function pointsFromPayload(payload: HourlyPayload): HourPoint[] {
  const hourly = payload.hourly;
  const points: HourPoint[] = [];

  for (let index = 0; index < hourly.time.length; index += 1) {
    const stamp = hourly.time[index];
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(stamp)) continue;
    points.push({
      date: stamp.slice(0, 10),
      hour: Number(stamp.slice(11, 13)),
      sample: {
        temperatureC: hourly.temperature_2m[index] ?? null,
        precipProbability: hourly.precipitation_probability[index] ?? null,
        precipMm: hourly.precipitation[index] ?? null,
        weatherCode: hourly.weather_code[index] ?? null,
        windKmh: hourly.wind_speed_10m[index] ?? null,
        cloudCover: hourly.cloud_cover[index] ?? null,
      },
    });
  }

  return points;
}

function dayChip(condition: string, precipProbability: number | null): string {
  const percent = precipProbability == null ? null : Math.round(precipProbability);
  if (condition === "Thunderstorm") return percent != null && percent >= 30 ? `Storm ${percent}%` : "Storm";
  if (condition === "Snow" || condition === "Snow showers") {
    return percent != null && percent >= 30 ? `Snow ${percent}%` : "Snow";
  }
  if (condition === "Fog") return "Fog";
  if (percent != null && percent >= 30) return `Rain ${percent}%`;
  if (condition === "Overcast") return "Overcast";
  return "Dry";
}

function slotView(date: string, slot: (typeof TIME_SLOTS)[number], samples: HourSample[], now: TorontoNow): SlotView {
  const scored = samples.length > 0 ? scoreSlot(samples) : null;
  return {
    id: slot.id,
    label: slot.label,
    startHour: slot.startHour,
    endHour: slot.endHour,
    past: isSlotPast(date, slot.endHour, now),
    score: scored?.score ?? null,
    band: scored?.band ?? null,
    summary: scored?.summary ?? "No forecast for this time.",
    temperatureC: scored?.temperatureC ?? null,
    precipProbability: scored?.precipProbability ?? null,
    windKmh: scored?.windKmh ?? null,
    condition: scored?.condition ?? "Unknown",
  };
}

export function buildForecastView(payload: HourlyPayload, now: TorontoNow): ForecastBody {
  const points = pointsFromPayload(payload);
  const dates: string[] = [];
  for (const point of points) {
    if (!dates.includes(point.date)) dates.push(point.date);
  }

  const days: DayView[] = dates.map((date) => {
    const label = formatDayLabel(date);
    const daytime = points.filter((point) => point.date === date && point.hour >= 10 && point.hour <= 17);
    const daytimeScore = scoreSlot(daytime.map((point) => point.sample));
    const slots = TIME_SLOTS.map((slot) => {
      const samples = points
        .filter((point) => point.date === date && point.hour >= slot.startHour && point.hour < slot.endHour)
        .map((point) => point.sample);
      return slotView(date, slot, samples, now);
    });
    const rankedSlots = slots
      .filter((slot) => !slot.past && slot.score != null)
      .sort((left, right) => (right.score ?? 0) - (left.score ?? 0) || left.startHour - right.startHour);

    return {
      date,
      weekday: label.weekday,
      monthDay: label.monthDay,
      dateLabel: label.label,
      highC: daytimeScore?.temperatureC ?? null,
      precipProbability: daytimeScore?.precipProbability ?? null,
      condition: daytimeScore?.condition ?? "Unknown",
      chip: daytimeScore ? dayChip(daytimeScore.condition, daytimeScore.precipProbability) : "No data",
      slots,
      rankedSlots,
    };
  });

  const rankedDays: RankedDay[] = days
    .flatMap((day) => {
      const scores = day.rankedSlots.map((slot) => slot.score).filter((score): score is number => score != null);
      if (scores.length === 0) return [];
      const bestSlot = day.rankedSlots[0];
      return [
        {
          date: day.date,
          dateLabel: day.dateLabel,
          score: Math.max(...scores),
          band: bestSlot.band ?? "bad",
          summary: bestSlot.summary,
          average: scores.reduce((sum, score) => sum + score, 0) / scores.length,
        },
      ];
    })
    .sort((left, right) => right.score - left.score || right.average - left.average || left.date.localeCompare(right.date))
    .map(({ average: _average, ...day }) => day);

  const rankedSlots: RankedSlot[] = days
    .flatMap((day) =>
      day.rankedSlots.flatMap((slot) => {
        if (slot.score == null || slot.band == null) return [];
        return [
          {
            date: day.date,
            dateLabel: day.dateLabel,
            slotId: slot.id,
            slotLabel: slot.label,
            score: slot.score,
            band: slot.band,
            summary: slot.summary,
          },
        ];
      }),
    )
    .sort((left, right) => right.score - left.score || left.date.localeCompare(right.date) || left.slotId.localeCompare(right.slotId));

  return {
    days,
    rankedDays,
    rankedSlots,
    best: rankedSlots[0] ?? null,
  };
}
