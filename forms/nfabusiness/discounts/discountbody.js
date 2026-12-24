const centsFrom = (dollars) => {
	const amount = Number(dollars);
	return Number.isFinite(amount) ? Math.round(amount * 100) : 0;
};

// A datetime field reads in the shop's own zone, so it leaves as an instant
const instantFrom = (value) => {
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
};

/**
 * Turns the fields into what the API keeps.
 *
 * Money is typed in dollars and kept in cents, a percentage is kept as the
 * points themselves, and the post types are a list the shop ticks rather
 * than a single value. An empty list means the code works on everything
 */
export const discountBodyFrom = (
	formData,
	{ clearEmptyDates = false } = {},
) => {
	const type = formData.get("type") || "percentage";
	const startsAt = formData.get("startsAt");
	const endsAt = formData.get("endsAt");
	const postTypes = formData.getAll("appliesToPostTypes");

	return {
		code: formData.get("code"),
		title: formData.get("title"),
		description: formData.get("description"),
		type,
		value:
			type === "fixed"
				? centsFrom(formData.get("value"))
				: Number(formData.get("value")),
		currency: formData.get("currency"),
		minSubtotalInCents: centsFrom(formData.get("minSubtotal")),
		maxDiscountInCents: centsFrom(formData.get("maxDiscount")),
		maxRedemptions: Number(formData.get("maxRedemptions")),
		maxRedemptionsPerUser: Number(formData.get("maxRedemptionsPerUser")),
		appliesToPostTypes: postTypes.length > 0 ? postTypes : undefined,
		allowGuests: formData.get("allowGuests"),
		startsAt: startsAt
			? instantFrom(startsAt)
			: clearEmptyDates
				? null
				: undefined,
		endsAt: endsAt ? instantFrom(endsAt) : clearEmptyDates ? null : undefined,
		active: formData.get("active"),
		status: formData.get("status"),
	};
};
