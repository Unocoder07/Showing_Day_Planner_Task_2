"use server";

import { saveShowing } from "@/lib/showings";

export async function createShowing(input: unknown) {
  return saveShowing(input);
}
