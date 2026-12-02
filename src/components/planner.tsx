"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { createShowing } from "@/app/actions";
import { loadCityForecast } from "@/lib/browser-forecast";
import { cityBySlug, DEFAULT_CITY } from "@/lib/cities";
import type { ForecastResult } from "@/lib/forecast-result";
import { presentShowing, type ShowingView } from "@/lib/present-showing";
import type { ShowingField } from "@/lib/validation";
import { ForecastPanel } from "./forecast-panel";
import { ShowingsPanel } from "./showings-panel";

type PlannerProps = {
  cities: { slug: string; name: string }[];
  initialShowings: ShowingView[];
  showingsError: string | null;
  storageReady: boolean;
};

function firstDate(forecast: ForecastResult): string {
  if (!forecast.ok) return "";
  return forecast.best?.date ?? forecast.days.find((day) => day.rankedSlots.length > 0)?.date ?? forecast.days[0]?.date ?? "";
}

function firstSlot(forecast: ForecastResult, date: string): string {
  if (!forecast.ok) return "";
  if (forecast.best && forecast.best.date === date) return forecast.best.slotId;
  return forecast.days.find((day) => day.date === date)?.rankedSlots[0]?.id ?? "";
}

export function Planner({ cities, initialShowings, showingsError, storageReady }: PlannerProps) {
  const request = useRef(0);
  const [forecast, setForecast] = useState<ForecastResult | null>(null);
  const [city, setCity] = useState(DEFAULT_CITY);
  const [pending, setPending] = useState(true);
  const [selectedDate, setSelectedDate] = useState("");
  const [showingDate, setShowingDate] = useState("");
  const [timeSlot, setTimeSlot] = useState("");
  const [scheduleTouched, setScheduleTouched] = useState(false);
  const [propertyAddress, setPropertyAddress] = useState("");
  const [agentName, setAgentName] = useState("");
  const [showings, setShowings] = useState(initialShowings);
  const [listError] = useState(showingsError);
  const [saving, setSaving] = useState(false);
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [formOk, setFormOk] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<ShowingField, string>>>({});

  function applyForecast(next: ForecastResult, resetSchedule: boolean) {
    setForecast(next);
    if (next.ok) {
      setShowings((current) =>
        current.map((showing) => (showing.citySlug === next.city.slug ? presentShowing(showing, next) : showing)),
      );
      const date = firstDate(next);
      setSelectedDate(date);
      if (resetSchedule || !scheduleTouched) {
        setShowingDate(date);
        setTimeSlot(firstSlot(next, date));
        if (resetSchedule) setScheduleTouched(false);
      }
    }
  }

  async function loadCity(slug: string, force: boolean, resetSchedule: boolean) {
    const knownCity = cityBySlug(slug);
    if (!knownCity) return;
    const id = ++request.current;
    setPending(true);
    setCity(knownCity.slug);
    setFieldErrors({});
    setFormMessage(null);
    const next = await loadCityForecast(slug, force);
    if (id !== request.current) return;
    applyForecast(next, resetSchedule);
    if (!next.ok) setForecast(next);
    setPending(false);
  }

  useEffect(() => {
    const others = [...new Set(initialShowings.map((showing) => showing.citySlug))].filter(
      (slug) => slug !== DEFAULT_CITY,
    );
    let cancelled = false;

    void (async () => {
      const id = ++request.current;
      const next = await loadCityForecast(DEFAULT_CITY, false);
      if (cancelled) return;
      if (id === request.current) {
        applyForecast(next, true);
        if (!next.ok) setForecast(next);
        setPending(false);
      }

      const rest = await Promise.all(others.map((slug) => loadCityForecast(slug, false)));
      if (cancelled) return;
      setShowings((current) =>
        current.map((showing) => {
          const match = rest.find((item) => item.ok && item.city.slug === showing.citySlug);
          return match?.ok ? presentShowing(showing, match) : showing;
        }),
      );
    })();

    return () => {
      cancelled = true;
    };
    // Load once for the first paint. Later city changes go through loadCity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function useSlot(date: string, slotId: string) {
    setSelectedDate(date);
    setShowingDate(date);
    setTimeSlot(slotId);
    setScheduleTouched(false);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("save-showing")?.scrollIntoView({
      behavior: reduce ? "auto" : "smooth",
      block: "start",
    });
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setFormMessage(null);
    setFieldErrors({});
    try {
      const result = await createShowing({
        propertyAddress,
        citySlug: city,
        showingDate,
        timeSlot,
        agentName,
      });
      setShowings(result.showings);
      setFormOk(result.ok);
      setFormMessage(result.message);
      setFieldErrors(result.fieldErrors);
      if (result.ok) {
        setPropertyAddress("");
        setScheduleTouched(false);
      }
    } catch {
      setFormOk(false);
      setFormMessage("We couldn't save that showing. Try again in a moment.");
    } finally {
      setSaving(false);
    }
  }

  const cityName = cities.find((item) => item.slug === city)?.name ?? "Toronto";

  return (
    <main className="w-full min-w-0 px-4 pb-10 sm:px-6 lg:px-8 2xl:px-12">
      <div className="neu flex w-full flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h1 className="font-heading text-3xl font-bold tracking-tight text-ink">Plan the showing</h1>
          <p className="mt-1 text-muted">Pick a city, see the week, and save the best time for the team.</p>
        </div>
        <div className="w-full lg:max-w-xs">
          <label htmlFor="city" className="block text-sm font-semibold">
            City
          </label>
          <select
            id="city"
            value={city}
            onChange={(event) => {
              void loadCity(event.target.value, false, true);
            }}
            className="field"
          >
            {cities.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-6 grid w-full min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <ForecastPanel
          forecast={forecast}
          pending={pending}
          selectedDate={selectedDate}
          onSelectDate={(date) => {
            setSelectedDate(date);
            if (!scheduleTouched && forecast?.ok) {
              const day = forecast.days.find((item) => item.date === date);
              if (day?.rankedSlots[0]) {
                setShowingDate(date);
                setTimeSlot(day.rankedSlots[0].id);
              }
            }
          }}
          onUseSlot={useSlot}
          onRefresh={() => {
            void loadCity(city, true, false);
          }}
        />
        <ShowingsPanel
          forecast={forecast}
          pending={pending}
          cityName={cityName}
          storageReady={storageReady}
          showingsError={listError}
          showings={showings}
          propertyAddress={propertyAddress}
          showingDate={showingDate}
          timeSlot={timeSlot}
          agentName={agentName}
          saving={saving}
          formMessage={formMessage}
          formOk={formOk}
          fieldErrors={fieldErrors}
          onAddress={setPropertyAddress}
          onDate={(value) => {
            setShowingDate(value);
            setSelectedDate(value);
            setScheduleTouched(true);
            if (forecast?.ok) {
              const day = forecast.days.find((item) => item.date === value);
              if (day?.rankedSlots[0]) setTimeSlot(day.rankedSlots[0].id);
            }
          }}
          onSlot={(value) => {
            setTimeSlot(value);
            setScheduleTouched(true);
          }}
          onAgent={setAgentName}
          onSubmit={onSubmit}
        />
      </div>
    </main>
  );
}
