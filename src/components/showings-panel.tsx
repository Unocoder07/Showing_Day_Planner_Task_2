"use client";

import { AlertTriangle } from "lucide-react";
import { useEffect, useRef, type FormEvent, type ReactNode } from "react";
import type { ForecastResult } from "@/lib/forecast-result";
import type { ShowingView } from "@/lib/showings";
import type { ShowingField } from "@/lib/validation";

type ShowingsPanelProps = {
  forecast: ForecastResult | null;
  pending: boolean;
  cityName: string;
  storageReady: boolean;
  showingsError: string | null;
  showings: ShowingView[];
  propertyAddress: string;
  showingDate: string;
  timeSlot: string;
  agentName: string;
  saving: boolean;
  formMessage: string | null;
  formOk: boolean;
  fieldErrors: Partial<Record<ShowingField, string>>;
  onAddress: (value: string) => void;
  onDate: (value: string) => void;
  onSlot: (value: string) => void;
  onAgent: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function ShowingsPanel({
  forecast,
  pending,
  cityName,
  storageReady,
  showingsError,
  showings,
  propertyAddress,
  showingDate,
  timeSlot,
  agentName,
  saving,
  formMessage,
  formOk,
  fieldErrors,
  onAddress,
  onDate,
  onSlot,
  onAgent,
  onSubmit,
}: ShowingsPanelProps) {
  const summaryRef = useRef<HTMLDivElement>(null);
  const days = forecast?.ok ? forecast.days.filter((day) => day.rankedSlots.length > 0) : [];
  const selectedDay = days.find((day) => day.date === showingDate) ?? days[0];
  const slots = (selectedDay?.slots ?? []).filter((slot) => !slot.past && slot.score != null);
  const errorEntries = Object.entries(fieldErrors).filter((entry): entry is [ShowingField, string] => Boolean(entry[1]));

  useEffect(() => {
    if (errorEntries.length > 0) summaryRef.current?.focus();
  }, [fieldErrors]);

  return (
    <div className="space-y-6">
      <section id="save-showing" aria-labelledby="save-heading" className="neu p-5 lg:sticky lg:top-6">
        <h2 id="save-heading" className="font-heading text-xl font-bold tracking-tight">
          Save a showing
        </h2>
        <p className="mt-1 text-sm text-muted">In {cityName}. The team will see the forecast for this time.</p>

        {!storageReady ? (
          <p role="status" className="neu-inset mt-3 px-3 py-2 text-sm text-ink">
            Saving is turned off until the database is connected. You can still compare times.
          </p>
        ) : null}

        <form className="mt-4 space-y-4" onSubmit={onSubmit} noValidate>
          {errorEntries.length > 0 ? (
            <div ref={summaryRef} tabIndex={-1} role="alert" id="form-error-summary" className="neu-inset bg-bad-bg px-3 py-3 text-sm text-bad">
              <p className="font-semibold">Fix the highlighted fields before saving.</p>
              <ul className="mt-2 list-disc pl-5">
                {errorEntries.map(([field, message]) => (
                  <li key={field}>
                    <a href={`#${fieldId(field)}`} className="underline">
                      {message}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <Field label="Property address" id="address" error={fieldErrors.propertyAddress}>
            <input
              id="address"
              value={propertyAddress}
              onChange={(event) => onAddress(event.target.value)}
              autoComplete="street-address"
              maxLength={200}
              aria-invalid={Boolean(fieldErrors.propertyAddress)}
              aria-describedby={fieldErrors.propertyAddress ? "address-error" : undefined}
              className="field"
            />
          </Field>

          <Field label="Date" id="showing-date" error={fieldErrors.showingDate}>
            <select
              id="showing-date"
              value={selectedDay?.date ?? ""}
              onChange={(event) => onDate(event.target.value)}
              aria-invalid={Boolean(fieldErrors.showingDate)}
              aria-describedby={fieldErrors.showingDate ? "showing-date-error" : undefined}
              className="field"
              disabled={days.length === 0}
            >
              {days.map((day) => (
                <option key={day.date} value={day.date}>
                  {day.dateLabel}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Time" id="time-slot" error={fieldErrors.timeSlot}>
            <select
              id="time-slot"
              value={slots.some((slot) => slot.id === timeSlot) ? timeSlot : (slots[0]?.id ?? "")}
              onChange={(event) => onSlot(event.target.value)}
              aria-invalid={Boolean(fieldErrors.timeSlot)}
              aria-describedby={fieldErrors.timeSlot ? "time-slot-error" : undefined}
              className="field"
              disabled={slots.length === 0}
            >
              {slots.map((slot) => (
                <option key={slot.id} value={slot.id}>
                  {slot.label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Agent name" id="agent-name" error={fieldErrors.agentName}>
            <input
              id="agent-name"
              value={agentName}
              onChange={(event) => onAgent(event.target.value)}
              autoComplete="name"
              maxLength={80}
              aria-invalid={Boolean(fieldErrors.agentName)}
              aria-describedby={fieldErrors.agentName ? "agent-name-error" : undefined}
              className="field"
            />
          </Field>

          <button type="submit" className="btn-primary w-full" disabled={saving || pending || !forecast?.ok}>
            {saving ? "Saving…" : "Save showing"}
          </button>
          {formMessage ? (
            <p role={formOk ? "status" : "alert"} className={formOk ? "text-sm text-ink" : "text-sm font-semibold text-bad"}>
              {formMessage}
            </p>
          ) : null}
        </form>
      </section>

      <section aria-labelledby="saved-heading">
        <h2 id="saved-heading" className="font-heading text-xl font-bold tracking-tight">
          Upcoming showings
        </h2>
        {showingsError ? (
          <p role="alert" className="neu-inset mt-3 bg-bad-bg px-4 py-3 text-sm font-semibold text-bad">
            {showingsError}
          </p>
        ) : null}
        {showings.length === 0 ? (
          <p className="neu mt-3 p-4 text-muted">
            No upcoming showings yet. Pick a time, then save it for the team.
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {showings.map((showing) => (
              <li key={showing.id} className="neu p-4">
                {showing.turnedBad ? (
                  <p className="neu-inset mb-3 flex items-start gap-2 bg-bad-bg px-3 py-2 text-sm font-semibold text-bad">
                    <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
                    Forecast has turned bad since this was booked.
                  </p>
                ) : null}
                <h3 className="font-heading text-lg font-bold tracking-tight">{showing.propertyAddress}</h3>
                <p className="text-sm text-muted">
                  {showing.cityName} · {showing.dateLabel} · {showing.slotLabel}
                </p>
                <p className="mt-2 text-sm">Agent: {showing.agentName}</p>
                {showing.currentSummary ? (
                  <p className="mt-3 text-sm">
                    <span className="font-semibold">Right now: </span>
                    {showing.currentSummary}
                    {showing.currentBandLabel && showing.currentScore != null
                      ? ` (${showing.currentBandLabel}, ${showing.currentScore})`
                      : ""}
                  </p>
                ) : (
                  <p className="mt-3 text-sm text-muted">{showing.forecastNote}</p>
                )}
                <p className="mt-1 text-sm text-muted">
                  When booked: {showing.bookedSummary} ({showing.bookedBandLabel}, {showing.bookedScore})
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function fieldId(field: ShowingField): string {
  if (field === "propertyAddress") return "address";
  if (field === "showingDate") return "showing-date";
  if (field === "timeSlot") return "time-slot";
  if (field === "agentName") return "agent-name";
  return "city";
}

function Field({
  label,
  id,
  error,
  children,
}: {
  label: string;
  id: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-sm font-semibold text-bad">
          {error}
        </p>
      ) : null}
    </div>
  );
}
