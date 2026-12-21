import he from "he";

export const toExcerpt = (stored, maxLength = 160) => {
	if (typeof stored !== "string") return "";

	const text = he
		.decode(he.decode(stored).replace(/<[^>]*>/g, " "))
		.replace(/\s+/g, " ")
		.trim();

	if (text.length <= maxLength) return text;

	const cut = text.slice(0, maxLength);
	const lastSpace = cut.lastIndexOf(" ");
	return `${cut.slice(0, lastSpace > maxLength * 0.6 ? lastSpace : maxLength).trimEnd()}…`;
};

export const toPublicComment = ({ email, user, ...comment } = {}) => ({
	...comment,
	user:
		user && typeof user === "object"
			? {
					_id: user._id,
					username: user.username,
					name: user.name,
					bio: user.bio,
					social: user.social,
					files: user.files,
				}
			: (user ?? null),
});

export const toPublicComments = (res) =>
	res?.success && Array.isArray(res.data)
		? { ...res, data: res.data.map(toPublicComment) }
		: res;
