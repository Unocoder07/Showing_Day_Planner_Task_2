import { z } from "zod";
import { CITY_SLUGS } from "./cities";
import { TIME_SLOT_IDS } from "./slots";

export const showingInputSchema = z.object({
  propertyAddress: z
    .string()
    .trim()
    .min(3, "Enter the property address (at least 3 characters).")
    .max(200, "That address is too long."),
  citySlug: z.enum(CITY_SLUGS, "Choose a city from the list."),
  showingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date this week."),
  timeSlot: z.enum(TIME_SLOT_IDS, "Choose a time slot."),
  agentName: z.string().trim().min(2, "Enter the agent's name.").max(80, "That name is too long."),
});

export type ShowingInput = z.infer<typeof showingInputSchema>;

export type ShowingField = keyof ShowingInput;

export function fieldErrorsFrom(error: z.ZodError): Partial<Record<ShowingField, string>> {
  const fieldErrors: Partial<Record<ShowingField, string>> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key !== "string" || key in fieldErrors) continue;
    if (key in showingInputSchema.shape) {
      fieldErrors[key as ShowingField] = issue.message;
    }
  }
  return fieldErrors;
}
