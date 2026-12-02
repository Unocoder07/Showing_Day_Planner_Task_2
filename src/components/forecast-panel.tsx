import { RefreshCw } from "lucide-react";
import type { ForecastResult } from "@/lib/forecast-result";
import type { SlotView } from "@/lib/forecast";
import { BAND_LABEL } from "@/lib/scoring";
import { WeatherIcon } from "./weather-icon";

type ForecastPanelProps = {
  forecast: ForecastResult | null;
  pending: boolean;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  onUseSlot: (date: string, slotId: string) => void;
  onRefresh: () => void;
};

function slotMeta(slot: SlotView): string {
  const parts: string[] = [];
  if (slot.temperatureC != null) parts.push(`${slot.temperatureC}°C`);
  if (slot.precipProbability != null) {
    const label = slot.condition.includes("Snow") ? "Snow" : "Rain";
    parts.push(`${label} ${slot.precipProbability}%`);
  }
  if (slot.windKmh != null) parts.push(`Wind ${slot.windKmh} km/h`);
  return parts.join(" · ");
}

export function ForecastPanel({
  forecast,
  pending,
  selectedDate,
  onSelectDate,
  onUseSlot,
  onRefresh,
}: ForecastPanelProps) {
  if (pending || !forecast) {
    return (
      <section id="forecast" aria-busy="true" aria-live="polite" className="space-y-3">
        <p className="text-muted">Loading the forecast…</p>
        <div className="neu h-32" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="neu h-24" />
          ))}
        </div>
      </section>
    );
  }

  if (!forecast.ok) {
    return (
      <section id="forecast" className="neu p-5" role="alert">
        <h2 className="font-heading text-xl">Forecast unavailable</h2>
        <p className="mt-2 text-muted">{forecast.message}</p>
        <button type="button" onClick={onRefresh} className="btn-primary mt-4">
          Try again
        </button>
      </section>
    );
  }

  const selected = forecast.days.find((day) => day.date === selectedDate) ?? forecast.days[0];

  return (
    <div id="forecast" className="min-w-0 max-w-full space-y-6">
      {forecast.warning ? (
        <p role="alert" className="neu-inset bg-bad-bg px-4 py-3 text-sm font-semibold text-bad">
          {forecast.warning}
        </p>
      ) : null}

      {forecast.best ? (
        <section className="neu p-5">
          <div className="neu-inset mb-4 h-1.5 w-16 bg-gold-bright" />
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-gold">Best time to show</p>
            <h2 className="mt-2 font-heading text-2xl font-bold tracking-tight text-ink">
              {forecast.best.dateLabel}, {forecast.best.slotLabel}
            </h2>
            <p className="mt-2 text-lg text-ink">{forecast.best.summary}</p>
            <p className="mt-1 text-sm font-semibold text-ink">
              {BAND_LABEL[forecast.best.band]} · {forecast.best.score}
            </p>
            <button
              type="button"
              className="btn-primary mt-4"
              onClick={() => {
                const best = forecast.best;
                if (best) onUseSlot(best.date, best.slotId);
              }}
            >
              Use this time
            </button>
          </div>
        </section>
      ) : (
        <section className="neu p-5">
          <h2 className="font-heading text-xl font-bold tracking-tight">No daytime slots left</h2>
          <p className="mt-2 text-muted">Today’s showing hours are over, and no later days came back from the forecast.</p>
        </section>
      )}

      <section aria-labelledby="week-heading">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="week-heading" className="font-heading text-xl font-bold tracking-tight">
              This week in {forecast.city.name}
            </h2>
            <p className="text-sm text-muted">Updated {forecast.updatedLabel}. Times are Toronto time.</p>
          </div>
          <button type="button" onClick={onRefresh} className="btn-quiet" aria-label="Refresh forecast">
            <RefreshCw aria-hidden="true" className="size-4" strokeWidth={1.75} />
            Refresh
          </button>
        </div>
        {forecast.days.length === 0 ? (
          <p className="neu p-4 text-muted">
            No forecast days were returned. Try refreshing.
          </p>
        ) : (
          <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {forecast.days.map((day) => {
              const pressed = day.date === selected?.date;
              return (
                <button
                  key={day.date}
                  type="button"
                  aria-pressed={pressed}
                  onClick={() => onSelectDate(day.date)}
                  className="neu-chip min-h-11 w-full cursor-pointer px-3 py-3 text-left"
                >
                  <span className="block text-sm font-semibold">{day.weekday}</span>
                  <span className="block text-sm text-muted">{day.monthDay}</span>
                  <span className="mt-2 flex items-center gap-1 text-sm font-semibold">
                    <WeatherIcon condition={day.condition} className="size-4" />
                    {day.highC == null ? "—" : `${day.highC}°`}
                  </span>
                  <span className="block text-xs text-muted">{day.rankedSlots.length === 0 ? "Passed" : day.chip}</span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {forecast.rankedDays.length > 0 ? (
        <section aria-labelledby="days-heading">
          <h2 id="days-heading" className="font-heading text-xl font-bold tracking-tight">
            Best days
          </h2>
          <ol className="mt-3 space-y-2">
            {forecast.rankedDays.map((day, index) => (
              <li key={day.date}>
                <button
                  type="button"
                  aria-pressed={day.date === selected?.date}
                  onClick={() => onSelectDate(day.date)}
                  className="neu-chip flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-left"
                >
                  <span className="w-6 font-semibold text-gold">{index + 1}</span>
                  <span>
                    <span className="block font-semibold">
                      {day.dateLabel} · {BAND_LABEL[day.band]}
                    </span>
                    <span className="block text-sm text-muted">{day.summary}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {selected ? (
        <section aria-labelledby="slots-heading">
          <h2 id="slots-heading" className="font-heading text-xl font-bold tracking-tight">
            Times on {selected.dateLabel}
          </h2>
          {selected.rankedSlots.length === 0 ? (
            <p className="neu mt-3 p-4 text-muted">
              Showing hours on this day are over. Pick a later day.
            </p>
          ) : (
            <ol className="mt-3 space-y-3">
              {selected.rankedSlots.map((slot, index) => (
                <li key={slot.id} className="neu p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-gold">
                        {index + 1} · {slot.band ? BAND_LABEL[slot.band] : "Unrated"}
                        {slot.score != null ? ` · ${slot.score}` : ""}
                      </p>
                      <h3 className="font-heading text-lg font-bold tracking-tight">{slot.label}</h3>
                    </div>
                    <WeatherIcon condition={slot.condition} />
                  </div>
                  <p className="mt-2 text-ink">{slot.summary}</p>
                  <p className="mt-1 text-sm text-muted">{slotMeta(slot)}</p>
                  <button type="button" className="btn-quiet mt-3" onClick={() => onUseSlot(selected.date, slot.id)}>
                    Use this time
                  </button>
                </li>
              ))}
            </ol>
          )}
        </section>
      ) : null}

      {forecast.rankedSlots.length > 0 ? (
        <details className="neu p-4">
          <summary className="cursor-pointer font-semibold">Every daytime slot, best to worst</summary>
          <ol className="mt-3 space-y-2">
            {forecast.rankedSlots.map((slot) => (
              <li key={`${slot.date}-${slot.slotId}`} className="text-sm">
                <span className="font-semibold">
                  {slot.dateLabel}, {slot.slotLabel}
                </span>
                <span className="text-muted">
                  {" "}
                  · {BAND_LABEL[slot.band]} · {slot.summary}
                </span>
              </li>
            ))}
          </ol>
        </details>
      ) : null}

    </div>
  );
}
