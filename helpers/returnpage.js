export const safeReturnPage = (value, fallback = "/") => {
	if (typeof value !== "string" || !value) return fallback;
	try {
		const url = new URL(value, window.location.origin);
		return url.origin === window.location.origin
			? `${url.pathname}${url.search}${url.hash}`
			: fallback;
	} catch {
		return fallback;
	}
};
