import "server-only";
import { loadCachedForecast } from "./load-forecast";
import { presentShowing, type ShowingBooking, type ShowingView } from "./present-showing";
import { slotById } from "./slots";
import { getSupabase, isStorageConfigured } from "./supabase";
import { getTorontoNow, isSlotPast } from "./time";
import { fieldErrorsFrom, showingInputSchema, type ShowingField } from "./validation";

export type { ShowingView };

export type ShowingList = {
  showings: ShowingView[];
  error: string | null;
  storageReady: boolean;
};

export type SaveResult = {
  ok: boolean;
  message: string | null;
  fieldErrors: Partial<Record<ShowingField, string>>;
  showings: ShowingView[];
};

type ShowingRow = {
  id: string;
  property_address: string;
  city_slug: string;
  showing_date: string;
  time_slot: string;
  agent_name: string;
  booked_score: number;
  booked_summary: string;
};

const STORAGE_OFF = "Saving is unavailable until the database is connected. You can still read the forecast.";
const SAVE_FAILED = "We couldn't save that showing. Try again in a moment.";
const LIST_FAILED = "Saved showings could not be loaded. The forecast is still available.";

export async function listShowingViews(): Promise<ShowingList> {
  if (!isStorageConfigured()) return { showings: [], error: null, storageReady: false };

  const supabase = getSupabase();
  if (!supabase) return { showings: [], error: null, storageReady: false };

  const now = getTorontoNow();
  const { data, error } = await supabase
    .from("showings")
    .select("id, property_address, city_slug, showing_date, time_slot, agent_name, booked_score, booked_summary")
    .gte("showing_date", now.date)
    .order("showing_date", { ascending: true })
    .order("time_slot", { ascending: true })
    .limit(50);

  if (error) {
    console.error("showings list failed", error.message);
    return { showings: [], error: LIST_FAILED, storageReady: true };
  }

  const rows = (data ?? []) as ShowingRow[];
  const upcoming = rows.filter((row) => {
    const slot = slotById(row.time_slot);
    if (!slot) return false;
    return !isSlotPast(row.showing_date, slot.endHour, now);
  });

  const slugs = [...new Set(upcoming.map((row) => row.city_slug))];
  const forecasts = new Map<string, Awaited<ReturnType<typeof loadCachedForecast>>>();
  await Promise.all(
    slugs.map(async (slug) => {
      forecasts.set(slug, await loadCachedForecast(slug));
    }),
  );

  return {
    storageReady: true,
    error: null,
    showings: upcoming.map((row) => presentShowing(rowToBooking(row), forecasts.get(row.city_slug) ?? null)),
  };
}

export async function saveShowing(input: unknown): Promise<SaveResult> {
  const current = await listShowingViews();
  const parsed = showingInputSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: null,
      fieldErrors: fieldErrorsFrom(parsed.error),
      showings: current.showings,
    };
  }

  if (!current.storageReady) {
    return { ok: false, message: STORAGE_OFF, fieldErrors: {}, showings: current.showings };
  }

  const forecast = await loadCachedForecast(parsed.data.citySlug);
  if (!forecast.ok) {
    return {
      ok: false,
      message: "We couldn't check the weather for that time, so the showing was not saved.",
      fieldErrors: {},
      showings: current.showings,
    };
  }

  const day = forecast.days.find((item) => item.date === parsed.data.showingDate);
  const slot = day?.slots.find((item) => item.id === parsed.data.timeSlot);
  if (!day || !slot) {
    return {
      ok: false,
      message: null,
      fieldErrors: { showingDate: "Choose a date in this week's forecast." },
      showings: current.showings,
    };
  }
  if (slot.past) {
    return {
      ok: false,
      message: null,
      fieldErrors: { timeSlot: "That time has already passed." },
      showings: current.showings,
    };
  }
  if (slot.score == null) {
    return {
      ok: false,
      message: "That time has no forecast yet, so the showing was not saved.",
      fieldErrors: {},
      showings: current.showings,
    };
  }

  const supabase = getSupabase();
  if (!supabase) {
    return { ok: false, message: STORAGE_OFF, fieldErrors: {}, showings: current.showings };
  }

  const { error } = await supabase.from("showings").insert({
    property_address: parsed.data.propertyAddress,
    city_slug: parsed.data.citySlug,
    showing_date: parsed.data.showingDate,
    time_slot: parsed.data.timeSlot,
    agent_name: parsed.data.agentName,
    booked_score: slot.score,
    booked_summary: slot.summary,
  });

  if (error) {
    console.error("showing insert failed", error.message);
    return { ok: false, message: SAVE_FAILED, fieldErrors: {}, showings: current.showings };
  }

  const refreshed = await listShowingViews();
  if (refreshed.error) {
    return {
      ok: true,
      message: "Saved, but the list could not be refreshed. Reload the page to see it.",
      fieldErrors: {},
      showings: current.showings,
    };
  }

  const staleNote =
    forecast.source === "stale" ? " Saved using the last available forecast, which may be out of date." : "";

  return {
    ok: true,
    message: `Saved. The team can see this showing below.${staleNote}`,
    fieldErrors: {},
    showings: refreshed.showings,
  };
}

function rowToBooking(row: ShowingRow): ShowingBooking {
  return {
    id: row.id,
    propertyAddress: row.property_address,
    citySlug: row.city_slug,
    showingDate: row.showing_date,
    timeSlot: row.time_slot,
    agentName: row.agent_name,
    bookedScore: row.booked_score,
    bookedSummary: row.booked_summary,
  };
}
