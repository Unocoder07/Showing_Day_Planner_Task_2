import { cityBySlug } from "./cities";
import type { ForecastResult } from "./forecast-result";
import { BAND_LABEL, bandFor, forecastTurnedBad } from "./scoring";
import { slotById } from "./slots";
import { formatDayLabel } from "./time";

export type ShowingBooking = {
  id: string;
  propertyAddress: string;
  citySlug: string;
  showingDate: string;
  timeSlot: string;
  agentName: string;
  bookedScore: number;
  bookedSummary: string;
};

export type ShowingView = ShowingBooking & {
  cityName: string;
  dateLabel: string;
  slotLabel: string;
  bookedBandLabel: string;
  currentSummary: string | null;
  currentScore: number | null;
  currentBandLabel: string | null;
  turnedBad: boolean;
  forecastNote: string | null;
};

export function presentShowing(booking: ShowingBooking, forecast: ForecastResult | null): ShowingView {
  const city = cityBySlug(booking.citySlug);
  const slot = slotById(booking.timeSlot);
  const base: ShowingView = {
    ...booking,
    cityName: city?.name ?? "Unknown city",
    dateLabel: formatDayLabel(booking.showingDate).label,
    slotLabel: slot?.label ?? booking.timeSlot,
    bookedBandLabel: BAND_LABEL[bandFor(booking.bookedScore)],
    currentSummary: null,
    currentScore: null,
    currentBandLabel: null,
    turnedBad: false,
    forecastNote: null,
  };

  if (!forecast || !forecast.ok) {
    return {
      ...base,
      forecastNote: "We don't have a current forecast for this time. The booking is still saved.",
    };
  }

  const day = forecast.days.find((item) => item.date === booking.showingDate);
  const current = day?.slots.find((item) => item.id === booking.timeSlot);
  if (!day || !current || current.score == null || current.band == null) {
    return { ...base, forecastNote: "This date is no longer in the 7-day forecast." };
  }

  return {
    ...base,
    currentSummary: current.summary,
    currentScore: current.score,
    currentBandLabel: BAND_LABEL[current.band],
    turnedBad: forecastTurnedBad(booking.bookedScore, current.score),
    forecastNote: null,
  };
}
