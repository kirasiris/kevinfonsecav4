import he from "he";

/**
 * Comment bodies are stored as entity-encoded HTML. One decode gives the
 * markup; once the tags are stripped, a second decode turns the entities left
 * in the text into characters. The result is only ever rendered as text.
 */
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

/**
 * The API sends the guest's email, and the populated user's, with every
 * comment. Anything handed to a client component ends up in the page HTML, so
 * only the fields the comment UI renders are kept.
 */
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
