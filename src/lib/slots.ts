export const TIME_SLOTS = [
  { id: "10-12", label: "10 AM–12 PM", startHour: 10, endHour: 12 },
  { id: "12-14", label: "12–2 PM", startHour: 12, endHour: 14 },
  { id: "14-16", label: "2–4 PM", startHour: 14, endHour: 16 },
  { id: "16-18", label: "4–6 PM", startHour: 16, endHour: 18 },
] as const;

export const TIME_SLOT_IDS = ["10-12", "12-14", "14-16", "16-18"] as const;

export type TimeSlotId = (typeof TIME_SLOTS)[number]["id"];

export function slotById(id: string) {
  return TIME_SLOTS.find((slot) => slot.id === id) ?? null;
}
