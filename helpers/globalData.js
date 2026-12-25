import { fetchurl } from "@/helpers/setTokenOnServer";

async function getAuthenticatedUser() {
	const res = await fetchurl(`/auth/me`, "GET", "default");
	return res;
}

// fetchurl resolves with the error instead of throwing it, so a failed settings
// read arrives as an Error object or as the API's error body, and neither of
// those carries `data`. Pages read `settings.data.<field>` directly, so hand
// them an empty object rather than `undefined`.
function normalizeSettings(settings) {
	if (settings?.data && typeof settings.data === "object") return settings;

	return {
		...settings,
		success: false,
		error: settings?.error || settings?.message,
		data: {},
	};
}

async function getSetting(params) {
	const res = await fetchurl(
		`/global/settings/${params}`,
		"GET",
		"force-cache",
	);
	return normalizeSettings(res);
}

async function getMenus(params) {
	const res = await fetchurl(`/global/pages${params}`, "GET", "force-cache");
	return res;
}

export async function getGlobalData() {
	const auth = await getAuthenticatedUser();
	const settings = await getSetting(process.env.NEXT_PUBLIC_SETTINGS_ID);
	const menus = await getMenus(`?page=1&status=published`);

	return { auth, settings, menus };
}
