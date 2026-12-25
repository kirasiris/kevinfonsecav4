"use server";

import { revalidatePath } from "next/cache";

/**
 * The root layout reads the settings record with `force-cache`, so the site
 * switches on the settings list (maintenance mode, inspect element) would
 * keep serving the old value to visitors long after they were flipped.
 * `router.refresh()` is not enough on its own: it re-renders the server
 * components but still hands them the cached fetch.
 *
 * Clearing the root layout drops that entry for every page under it.
 */
export async function revalidateLayout() {
	revalidatePath("/", "layout");
}
