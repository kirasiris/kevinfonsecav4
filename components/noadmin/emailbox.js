"use client";

/**
 * Conversation view for the admin inbox: one email, every reply stored under
 * it, and an optional reply composer. Built after CommentBox, minus what an
 * admin-only inbox has no use for: resource/model linking, pagination and
 * profile links.
 *
 *   <EmailBox email={email} replies={replies} auth={auth} token={token} />
 *   <EmailBox email={newsletter} replies={replies} displayComposer={false} />
 *
 * A thread is the root email plus every ContactEmail whose `parentId` is that
 * root, read oldest first. Like Gmail it never paginates: from FOLD_MIN
 * messages on, everything between the first message and the last KEEP_LATEST
 * folds into an "N older messages" control, and only the newest or unread
 * message starts expanded.
 *
 * Bodies are untrusted. The contact form is public, and entity-encoded markup
 * survives the API's sanitiser and becomes live tags once decoded. Plain text
 * is therefore rendered by React, and HTML only ever reaches an iframe
 * sandboxed without `allow-scripts`.
 *
 * Requires `react`, `swr`, `he`, `react-toastify`, Bootstrap 5.3 CSS and
 * Font Awesome.
 */

import {
	useEffect,
	useId,
	useMemo,
	useRef,
	useState,
	useSyncExternalStore,
} from "react";
import { useRouter } from "next/navigation";
import he from "he";
import useSWR from "swr";
import { toast } from "react-toastify";
import { fetchurl } from "@/helpers/setTokenOnServer";
import MyTextArea from "@/components/global/myfinaltextarea";

const MAX_SUBJECT = 200;
const MAX_TEXT = 20000;
// The form key MyTextArea publishes the body under, and the key the composer
// reads back out of FormData.
const BODY_FIELD = "text";
const FOLD_MIN = 5;
const KEEP_LATEST = 2;
// advancedResults pages at 25 rows unless told otherwise, and a thread is
// read in one request, so the ceiling sits far above any real conversation.
const THREAD_LIMIT = 1000;
const SNIPPET_LENGTH = 160;
const MIN_FRAME_HEIGHT = 24;
// Content sized in vh grows with the frame it sits in, so fitting the frame to
// it never settles. Past this height the frame scrolls instead.
const MAX_FRAME_HEIGHT = 20000;

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;
const EMAIL_ADDRESS = /^[^\s@|<>]+@[^\s@|<>]+\.[^\s@|<>]+$/;
const LABEL_TONES = new Set([
	"primary",
	"secondary",
	"success",
	"danger",
	"warning",
	"info",
	"dark",
]);

/*
 * Scoped to `.email-box` and hoisted by React, which dedupes on `href`, so
 * several instances on one page still emit a single tag.
 */
const STYLES = `
.email-box {
  --email-pad: 1.25rem;
  --email-gutter: 3.375rem;
  overflow: hidden;
}
.email-box .email-min-w-0 { min-width: 0; }
.email-box .email-box-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem 1rem;
  padding: 1.5rem var(--email-pad) 1rem;
  border-bottom: 1px solid var(--bs-border-color-translucent);
}
.email-box .email-thread { list-style: none; margin: 0; padding: 0; }
.email-box .email-thread > li + li {
  border-top: 1px solid var(--bs-border-color-translucent);
}
.email-box .email-toggle {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 0.25rem 0.875rem;
  width: 100%;
  padding: 1rem var(--email-pad);
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: start;
}
.email-box button.email-toggle { cursor: pointer; }
.email-box button.email-toggle:hover { background-color: var(--bs-tertiary-bg); }
.email-box button.email-toggle:focus-visible,
.email-box .email-fold:focus-visible {
  outline: 2px solid var(--bs-primary);
  outline-offset: -2px;
}
.email-box .is-collapsed .email-toggle { padding-block: 0.625rem; }
.email-box .email-toggle-date {
  align-self: start;
  padding-top: 0.125rem;
  font-size: 0.8125rem;
  color: var(--bs-secondary-color);
  white-space: nowrap;
}
.email-box .is-collapsed .email-toggle-date { align-self: center; padding-top: 0; }
.email-box .email-row-text {
  display: flex;
  align-items: baseline;
  gap: 0.75rem;
  min-width: 0;
}
.email-box .email-row-name {
  flex: 0 0 auto;
  max-width: 14rem;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.email-box .email-snippet {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--bs-secondary-color);
}
.email-box .email-sender-address {
  font-size: 0.875rem;
  color: var(--bs-secondary-color);
  overflow-wrap: anywhere;
}
.email-box .email-to-line { font-size: 0.8125rem; color: var(--bs-secondary-color); }
.email-box .email-message-body {
  padding: 0 var(--email-pad) 1.5rem calc(var(--email-pad) + var(--email-gutter));
}
.email-box .email-plain {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  line-height: 1.6;
}
.email-box .email-frame {
  display: block;
  width: 100%;
  border: 0;
  background: transparent;
}

/* Two hairlines with the hidden count sitting on them: the folded middle of
   a long thread reads as a stack of messages rather than a plain link. */
.email-box .email-fold {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
  padding: 0.5rem var(--email-pad);
  border: 0;
  background: transparent;
  color: var(--bs-secondary-color);
  font: inherit;
  font-size: 0.875rem;
  cursor: pointer;
}
.email-box .email-fold::before {
  content: "";
  position: absolute;
  inset-inline: 0;
  top: 50%;
  height: 0.5rem;
  transform: translateY(-50%);
  border-block: 1px solid var(--bs-border-color);
  pointer-events: none;
}
.email-box .email-fold-count,
.email-box .email-fold-label {
  position: relative;
  background-color: var(--bs-body-bg);
}
.email-box .email-fold-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 2.5rem;
  height: 2.5rem;
  padding-inline: 0.5rem;
  border: 1px solid var(--bs-border-color);
  border-radius: 50rem;
  font-weight: 600;
  color: var(--bs-emphasis-color);
  transition: border-color 0.15s ease-in-out;
}
.email-box .email-fold-label { padding-inline: 0.375rem; }
.email-box .email-fold:hover .email-fold-count { border-color: var(--bs-secondary-color); }
.email-box .email-fold:hover .email-fold-label { color: var(--bs-emphasis-color); }

.email-box .email-footer {
  display: flex;
  align-items: flex-start;
  gap: 0.875rem;
  padding: 1rem var(--email-pad) 1.25rem;
  border-top: 1px solid var(--bs-border-color-translucent);
}
.email-box .email-footer.is-idle {
  padding-left: calc(var(--email-pad) + var(--email-gutter));
}
.email-box .email-composer {
  flex: 1 1 auto;
  min-width: 0;
  border: 1px solid var(--bs-border-color);
  border-radius: var(--bs-border-radius-lg);
  background-color: var(--bs-body-bg);
  box-shadow: var(--bs-box-shadow-sm);
}
.email-box .email-composer .email-subject {
  padding: 0.625rem 1rem;
  border: 0;
  border-bottom: 1px solid var(--bs-border-color-translucent);
  border-radius: 0;
  box-shadow: none;
}
.email-box .email-composer .email-subject:focus {
  box-shadow: inset 0 -2px 0 var(--bs-primary);
}
.email-box .email-composer textarea.form-control {
  min-height: 10rem;
  resize: vertical;
}
.email-box .email-recipient {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: baseline;
  column-gap: 0.375rem;
  max-width: 100%;
  padding: 0.125rem 0.625rem;
  border: 1px solid var(--bs-border-color);
  border-radius: 50rem;
  background-color: var(--bs-tertiary-bg);
  overflow-wrap: anywhere;
}

@keyframes email-shake {
  0%, 100% { transform: translateX(0); }
  20%, 60% { transform: translateX(-6px); }
  40%, 80% { transform: translateX(6px); }
}
.email-box .is-shaking { animation: email-shake 0.4s ease-in-out; }

@media (max-width: 575.98px) {
  .email-box .email-row-text { flex-direction: column; align-items: stretch; gap: 0; }
  .email-box .email-row-name { max-width: none; }
  .email-box .email-message-body,
  .email-box .email-footer.is-idle { padding-left: var(--email-pad); }
}
@media (prefers-reduced-motion: reduce) {
  .email-box .is-shaking { animation: none; }
}
`;

/* ------------------------------------------------------------------- text */

/**
 * One pass, deliberately: looping until the string stops changing peels
 * `&amp;lt;img onerror=...&amp;gt;` down to a live tag.
 */
const decodeEntities = (value) => he.decode(String(value ?? ""));

const escapeHtml = (value) =>
	String(value).replace(
		/[<>&"']/g,
		(character) =>
			({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&#39;" })[
				character
			],
	);

/** Turns the composer's plain text into the paragraph markup emails expect. */
const plainTextToHtml = (text) =>
	String(text ?? "")
		.replace(/\r\n?/g, "\n")
		.split(/\n{2,}/)
		.map((block) => block.trim())
		.filter(Boolean)
		.map((block) => `<p>${escapeHtml(block).replace(/\n/g, "<br />")}</p>`)
		.join("");

/*
 * The API's sanitiser escapes `<` in text it does not recognise as a tag, so a
 * stored body holding one of these real tags was written as HTML. A visitor's
 * plain "I <3 you" arrives as "I &lt;3 you" and stays plain text.
 */
const HTML_TAG =
	/<(?:a|abbr|address|article|b|blockquote|br|center|code|div|em|figure|font|h[1-6]|hr|i|img|li|ol|p|pre|s|section|small|span|strong|sub|sup|table|tbody|td|tfoot|th|thead|tr|u|ul)(?=[\s/>])[^>]*>/i;

const looksLikeHtml = (value) => HTML_TAG.test(value);

const BLOCK_TAG =
	/<\/?(?:address|article|blockquote|br|dd|div|dl|dt|figcaption|figure|h[1-6]|hr|li|ol|p|pre|section|table|tbody|td|tfoot|th|thead|tr|ul)\b[^>]*>/gi;

/** Block tags become a space; inline ones vanish, so "</a>." stays "link." */
const stripTags = (html) =>
	String(html)
		.replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, " ")
		.replace(BLOCK_TAG, " ")
		.replace(/<[^>]*>/g, "");

/** Rich mode publishes `<p><br></p>` for an empty body, so tags are ignored. */
const hasText = (value, isHtml) =>
	(isHtml
		? stripTags(value).replace(/&nbsp;|\u00a0/gi, " ")
		: String(value)
	).trim().length > 0;

const MEDIA_TAG = /<(?:img|video|audio)\b/i;

/** Text, or for HTML an embedded image or clip: a photo alone is a message. */
const hasContent = (value, isHtml) =>
	hasText(value, isHtml) || (isHtml && MEDIA_TAG.test(String(value)));

const snippetOf = (body, isHtml) => {
	const text = isHtml ? decodeEntities(stripTags(body)) : String(body);
	const flat = text.replace(/\s+/g, " ").trim();
	return flat.length > SNIPPET_LENGTH
		? `${flat.slice(0, SNIPPET_LENGTH - 1).trimEnd()}…`
		: flat;
};

/* ------------------------------------------------------------------- urls */

const parseUrl = (value) => {
	try {
		return new URL(String(value).trim());
	} catch {
		return null;
	}
};

const safeLinkUrl = (value) => {
	const url = parseUrl(value);
	return url && (url.protocol === "https:" || url.protocol === "http:")
		? url.toString()
		: null;
};

/** A remote http image would be blocked as mixed content. */
const safeImageUrl = (value) => {
	const raw = String(value ?? "").trim();
	if (!raw) return null;
	if (raw.startsWith("/") && !raw.startsWith("//")) return raw;
	const url = parseUrl(raw);
	return url?.protocol === "https:" ? url.toString() : null;
};

const URL_IN_TEXT = /\bhttps?:\/\/[^\s<>"'`]+/gi;
const TRAILING_PUNCTUATION = /[.,;:!?)\]}'"]+$/;

const linkify = (text) => {
	const parts = [];
	let cursor = 0;

	for (const match of text.matchAll(URL_IN_TEXT)) {
		const label = match[0].replace(TRAILING_PUNCTUATION, "");
		const href = safeLinkUrl(label);
		if (!href) continue;

		if (match.index > cursor) parts.push(text.slice(cursor, match.index));
		parts.push(
			<a
				key={match.index}
				href={href}
				target="_blank"
				rel="noopener noreferrer nofollow"
			>
				{label}
			</a>,
		);
		cursor = match.index + label.length;
	}

	if (cursor < text.length) parts.push(text.slice(cursor));
	return parts;
};

/* ----------------------------------------------------------- normalising */

/** `parentId` and `user` arrive populated, as an id string, null or ''. */
const normalizeId = (value) => {
	if (value === null || value === undefined || value === "") return null;
	if (typeof value === "object") return value._id ? String(value._id) : null;
	return String(value);
};

const timeOf = (message) => new Date(message.createdAt).getTime() || 0;

const firstNameOf = (name) =>
	String(name ?? "")
		.trim()
		.split(/\s+/)[0] || "";

/** Split exactly like the API does, so both sides agree on a malformed entry. */
const parseRecipient = (value) => {
	const [name = "", address = ""] = String(value ?? "").split("|");
	return {
		name: decodeEntities(name).trim(),
		email: address.trim().toLowerCase(),
	};
};

const parseRecipients = (list) =>
	Array.isArray(list)
		? list
				.map(parseRecipient)
				.filter((recipient) => recipient.name || recipient.email)
		: [];

// `|` separates the name from the address in "Name|email" recipient strings.
const recipientField = (value) =>
	String(value ?? "")
		.replace(/[|\r\n]+/g, " ")
		.trim();

const authorHandleOf = (auth) =>
	auth?.username ||
	auth?.name ||
	auth?.user?.username ||
	auth?.user?.name ||
	"";

/** Session objects differ between apps, so the common shapes are all tried. */
const authorAvatarOf = (auth) =>
	safeImageUrl(
		auth?.files?.avatar?.location?.secure_location ||
			auth?.user?.files?.avatar?.location?.secure_location ||
			auth?.avatar ||
			auth?.image,
	);

const ownerOf = (auth) => ({
	id: normalizeId(auth?.userId || auth?._id || auth?.user?._id),
	email: String(auth?.email || auth?.user?.email || "")
		.trim()
		.toLowerCase(),
});

/*
 * Matched on the user id only. The public form takes any address, so a
 * message claiming the admin's email is still somebody else's.
 */
const isOwnMessage = (message, owner) =>
	Boolean(owner.id) && message.userId === owner.id;

const toMessage = (raw, decode) => {
	const stored = raw?.text;
	// An object body is still encrypted: there is nothing to render.
	const locked =
		stored !== null && stored !== undefined && typeof stored === "object";
	const source = locked ? "" : String(stored ?? "");
	const isHtml = !locked && looksLikeHtml(source);
	// HTML is used exactly as stored; decoding it is what arms escaped tags.
	const body = isHtml || !decode ? source : decodeEntities(source);
	const email = String(raw?.email ?? "")
		.trim()
		.toLowerCase();

	return {
		_id: normalizeId(raw?._id) ?? "",
		parentId: normalizeId(raw?.parentId),
		userId: normalizeId(raw?.user),
		name: decodeEntities(raw?.name).trim() || email || "Unknown sender",
		email,
		recipients: parseRecipients(raw?.recipients),
		postType: raw?.postType || "contact",
		body,
		isHtml,
		locked,
		snippet: locked ? "Encrypted message" : snippetOf(body, isHtml),
		isUnread: raw?.status === "pending",
		createdAt: raw?.createdAt ?? null,
	};
};

const toLineOf = (message, isMine) => {
	if (!isMine) return "to me";
	const list = message.recipients;
	if (list.length === 0) return "";
	if (list.length === 1) return `to ${list[0].name || list[0].email}`;
	if (list.length <= 3) {
		return `to ${list
			.map((recipient) => firstNameOf(recipient.name) || recipient.email)
			.join(", ")}`;
	}
	return `to ${list.length} recipients`;
};

/* -------------------------------------------------------------------- api */

const isEmptyListReply = (payload) =>
	payload?.status === "fail" &&
	/does not exists?/i.test(String(payload?.message ?? ""));

/**
 * `fetchurl` resolves with its failure instead of throwing: a body that is not
 * JSON arrives as an Error, a JSON failure as the parsed body. Both become
 * throws here so SWR and the send handler see them.
 */
const callApi = async (
	path,
	{ method = "GET", body = null, isRemote = false } = {},
) => {
	let payload;
	try {
		payload = await fetchurl(
			path,
			method,
			"no-cache",
			body,
			undefined,
			false,
			isRemote,
		);
	} catch (failure) {
		throw new Error(failure?.message || `${method} ${path} failed.`);
	}

	if (payload instanceof Error) {
		throw new Error(`${method} ${path} did not answer with JSON.`);
	}

	// An empty list answers 404 "This page does not exists".
	if (method === "GET" && isEmptyListReply(payload)) {
		return { success: true, data: [] };
	}

	if (
		!payload ||
		typeof payload !== "object" ||
		payload.success === false ||
		payload.status === "error" ||
		payload.status === "fail" ||
		payload.error
	) {
		const detail = payload?.message || payload?.error;
		throw new Error(
			typeof detail === "string" && detail
				? detail
				: `${method} ${path} failed.`,
		);
	}

	return payload;
};

const rowsOf = (payload) => {
	if (Array.isArray(payload)) return payload;
	if (Array.isArray(payload?.data)) return payload.data;
	return [];
};

/* ------------------------------------------------------------------ dates */

const subscribeToNothing = () => () => {};
const useHydrated = () =>
	useSyncExternalStore(
		subscribeToNothing,
		() => true,
		() => false,
	);

const LONG_FORMAT = {
	month: "short",
	day: "numeric",
	year: "numeric",
	hour: "numeric",
	minute: "2-digit",
};
const TIME_FORMAT = { hour: "numeric", minute: "2-digit" };
const DAY_FORMAT = { month: "short", day: "numeric" };
const DATE_FORMAT = { month: "short", day: "numeric", year: "numeric" };

/*
 * The server renders in UTC and the browser in its own zone, so the local
 * format waits for hydration instead of mismatching it.
 */
const formatDate = (date, options, local) =>
	new Intl.DateTimeFormat(
		"en-US",
		local ? options : { ...options, timeZone: "UTC" },
	).format(date);

const RELATIVE_UNITS = [
	["year", 31536000],
	["month", 2592000],
	["week", 604800],
	["day", 86400],
	["hour", 3600],
	["minute", 60],
];

const relativeLabel = (date) => {
	const seconds = Math.round((date.getTime() - Date.now()) / 1000);
	const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
	for (const [unit, size] of RELATIVE_UNITS) {
		if (Math.abs(seconds) >= size) {
			return formatter.format(Math.round(seconds / size), unit);
		}
	}
	return "just now";
};

const shortLabel = (date) => {
	const now = new Date();
	if (date.toDateString() === now.toDateString()) {
		return formatDate(date, TIME_FORMAT, true);
	}
	if (date.getFullYear() === now.getFullYear()) {
		return formatDate(date, DAY_FORMAT, true);
	}
	return formatDate(date, DATE_FORMAT, true);
};

/**
 * `variant="long"` reads "Nov 28, 2026, 10:42 AM", `variant="short"` reads
 * like an inbox column: the time today, the day this year, the full date
 * before that.
 */
export const EmailDate = ({
	value,
	variant = "long",
	withRelative = false,
	className = "",
}) => {
	const hydrated = useHydrated();
	const date = new Date(value ?? "");
	if (!value || Number.isNaN(date.getTime())) return null;

	const full = formatDate(date, LONG_FORMAT, hydrated);
	let label = full;
	if (variant === "short") {
		label = hydrated ? shortLabel(date) : formatDate(date, DATE_FORMAT, false);
	}

	return (
		<time
			dateTime={date.toISOString()}
			title={full}
			className={className || undefined}
		>
			{label}
			{withRelative && hydrated && (
				<span className="text-body-secondary">{` (${relativeLabel(date)})`}</span>
			)}
		</time>
	);
};

/* ---------------------------------------------------------------- avatars */

const PALETTES = [
	"bg-primary-subtle text-primary-emphasis",
	"bg-info-subtle text-info-emphasis",
	"bg-secondary-subtle text-secondary-emphasis",
];

const LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;

/**
 * Iterates code points, so an accented initial is never halved, and skips
 * punctuation: "O'Brien" gives "O", and "(Ana)" or "<b>Bot</b>" no stray "(" or "<".
 */
const initialsOf = (name) => {
	const words = String(name ?? "")
		.trim()
		.split(/\s+/)
		.map((word) =>
			Array.from(word).filter((character) => LETTER_OR_DIGIT.test(character)),
		)
		.filter((letters) => letters.length > 0);
	if (words.length === 0) return "?";
	if (words.length === 1) return words[0].slice(0, 2).join("").toUpperCase();
	return (words[0][0] + words[words.length - 1][0]).toUpperCase();
};

/** Deterministic so server and client agree. */
const paletteFor = (name) => {
	let hash = 0;
	for (const character of String(name ?? "")) {
		hash = (hash * 31 + character.codePointAt(0)) % 997;
	}
	return PALETTES[hash % PALETTES.length];
};

export const EmailAvatar = ({
	name = "",
	src = null,
	size = 40,
	mine = false,
}) => {
	const safeSrc = safeImageUrl(src);

	if (safeSrc) {
		return (
			<img
				src={safeSrc}
				alt=""
				width={size}
				height={size}
				loading="lazy"
				decoding="async"
				referrerPolicy="no-referrer"
				className="rounded-circle object-fit-cover flex-shrink-0"
				style={{ width: size, height: size }}
			/>
		);
	}

	return (
		<span
			aria-hidden="true"
			className={`d-inline-flex align-items-center justify-content-center flex-shrink-0 rounded-circle fw-semibold ${
				mine ? "text-bg-dark" : paletteFor(name)
			}`}
			style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}
		>
			{initialsOf(name)}
		</span>
	);
};

/* ----------------------------------------------------------------- bodies */

const FRAME_CSP =
	"default-src 'none'; img-src 'self' https: data:; media-src 'self' https:; style-src 'unsafe-inline'; font-src https: data:";

const FRAME_STYLES = `
:root { color-scheme: light; }
html { overflow-x: hidden; }
/* Painted white like paper, not transparent: HTML email is written for a
   light page and stays readable even if the dashboard ever goes dark. */
body.email-frame-body {
  margin: 0;
  display: flow-root;
  color: #212529;
  background: #fff;
  font: 1rem/1.6 system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", "Noto Sans", "Liberation Sans", Arial, sans-serif;
  overflow-wrap: anywhere;
}
body.email-frame-body > :first-child { margin-top: 0; }
body.email-frame-body > :last-child { margin-bottom: 0; }
p, ul, ol, blockquote, pre, table, figure { margin: 0 0 1rem; }
h1, h2, h3, h4, h5, h6 { margin: 0 0 0.5rem; line-height: 1.25; }
a { color: #0d6efd; }
img, video, iframe { max-width: 100%; }
img, video { height: auto; }
table { display: block; max-width: 100%; overflow-x: auto; border-collapse: collapse; }
td, th { padding: 0.25rem 0.5rem; }
blockquote { padding-left: 0.75rem; border-left: 3px solid #dee2e6; color: #6c757d; }
pre, code { font-family: SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace; font-size: 0.875em; }
pre { white-space: pre-wrap; }
hr { border: 0; border-top: 1px solid #dee2e6; }
`;

const DOCUMENT_LEVEL_TAG = /<\/?(?:base|link|meta)\b[^>]*>/gi;

/*
 * `<meta http-equiv="refresh">` would navigate the frame and `<base>` would
 * retarget its links; the sandbox stops neither, so they are dropped first.
 * Repeated until nothing matches, because a single pass turns
 * `<me<meta>ta http-equiv=...>` into a live `<meta>`. Every pass that changes
 * the string shortens it, so the loop ends.
 */
const neutralize = (html) => {
	let current = String(html);
	for (;;) {
		const next = current.replace(DOCUMENT_LEVEL_TAG, "");
		if (next === current) return current;
		current = next;
	}
};

const buildSrcDoc = (html) =>
	`<!doctype html><html><head><meta charset="utf-8">` +
	`<meta http-equiv="Content-Security-Policy" content="${FRAME_CSP}">` +
	`<meta name="referrer" content="no-referrer">` +
	`<base target="_blank"><style>${FRAME_STYLES}</style></head>` +
	`<body class="email-frame-body">${neutralize(html)}</body></html>`;

/**
 * `allow-same-origin` is there only so this component can read the frame's
 * height. It is safe solely because `allow-scripts` is absent: never add both.
 * `allow-popups-to-escape-sandbox` lets a clicked link open as a normal tab.
 */
const SandboxedHtml = ({ html, title }) => {
	const frameRef = useRef(null);
	const [height, setHeight] = useState(MIN_FRAME_HEIGHT);
	const srcDoc = useMemo(() => buildSrcDoc(html), [html]);

	useEffect(() => {
		const frame = frameRef.current;
		if (!frame) return undefined;

		let frameRequest = 0;
		let observedBody = null;
		const media = new Set();

		const bodyOf = () => {
			try {
				const body = frame.contentDocument?.body;
				// The initial about:blank document reports "complete" too.
				return body?.classList.contains("email-frame-body") ? body : null;
			} catch {
				// Cross-origin: the frame navigated away from its srcdoc.
				return null;
			}
		};

		const measure = () => {
			frameRequest = 0;
			const body = bodyOf();
			if (!body) return;
			const next = Math.min(
				MAX_FRAME_HEIGHT,
				Math.max(MIN_FRAME_HEIGHT, Math.ceil(body.scrollHeight)),
			);
			setHeight((current) => (Math.abs(current - next) < 1 ? current : next));
		};

		const schedule = () => {
			if (!frameRequest) frameRequest = requestAnimationFrame(measure);
		};

		const observer =
			typeof ResizeObserver === "function"
				? new ResizeObserver(schedule)
				: null;

		const releaseMedia = () => {
			for (const element of media) {
				element.removeEventListener("load", schedule);
				element.removeEventListener("loadedmetadata", schedule);
				element.removeEventListener("error", schedule);
			}
			media.clear();
		};

		const watch = () => {
			const body = bodyOf();
			if (!body) return;

			// A new srcdoc replaces the whole document. Letting go of the old one's
			// elements keeps the detached document from staying in memory.
			if (observedBody !== body) {
				if (observedBody) {
					observer?.unobserve(observedBody);
					releaseMedia();
				}
				observer?.observe(body);
				observedBody = body;
			}

			for (const element of body.querySelectorAll("img, video")) {
				if (media.has(element)) continue;
				media.add(element);
				element.addEventListener("load", schedule);
				element.addEventListener("loadedmetadata", schedule);
				element.addEventListener("error", schedule);
			}

			schedule();
		};

		// Width changes reflow the content, so the frame itself is watched too.
		observer?.observe(frame);
		frame.addEventListener("load", watch);
		// A server-rendered frame can finish loading before hydration.
		watch();

		return () => {
			frame.removeEventListener("load", watch);
			observer?.disconnect();
			if (frameRequest) cancelAnimationFrame(frameRequest);
			releaseMedia();
			observedBody = null;
		};
	}, [srcDoc]);

	return (
		<iframe
			ref={frameRef}
			title={title}
			className="email-frame"
			sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
			referrerPolicy="no-referrer"
			srcDoc={srcDoc}
			style={{ height }}
		/>
	);
};

const MessageBody = ({ message, emptyText }) => {
	if (message.locked) {
		return (
			<p className="text-body-secondary fst-italic mb-0">
				<i className="fa-solid fa-lock align-middle me-2" aria-hidden />
				This message is encrypted and could not be read.
			</p>
		);
	}

	if (!hasContent(message.body, message.isHtml)) {
		return <p className="text-body-secondary fst-italic mb-0">{emptyText}</p>;
	}

	if (message.isHtml) {
		return (
			<SandboxedHtml
				html={message.body}
				title={`Message from ${message.name}`}
			/>
		);
	}

	return <div className="email-plain">{linkify(message.body)}</div>;
};

/* --------------------------------------------------------------- messages */

const Message = ({
	message,
	expanded = false,
	collapsible = true,
	isMine = false,
	avatarSrc = null,
	toLine = "",
	emptyText = "",
	onToggle = () => {},
}) => {
	const bodyId = useId();

	const header = (
		<>
			<EmailAvatar
				name={message.name}
				src={isMine ? avatarSrc : null}
				mine={isMine}
			/>

			{expanded ? (
				<span className="email-min-w-0">
					<span className="d-flex flex-wrap align-items-baseline column-gap-2">
						<span className="fw-semibold text-break">{message.name}</span>
						{message.email && (
							<span className="email-sender-address">{`<${message.email}>`}</span>
						)}
						{message.isUnread && (
							<span className="badge rounded-pill text-bg-primary">New</span>
						)}
					</span>
					{toLine && <span className="email-to-line d-block">{toLine}</span>}
				</span>
			) : (
				<span className="email-row-text">
					<span className="email-row-name">
						{isMine ? "me" : message.name}
						{message.isUnread && (
							<span className="visually-hidden"> (unread)</span>
						)}
					</span>
					<span className="email-snippet">{message.snippet}</span>
				</span>
			)}

			<span className="email-toggle-date">
				{expanded ? (
					<>
						<EmailDate
							className="d-none d-md-inline"
							value={message.createdAt}
							withRelative
						/>
						<EmailDate
							className="d-md-none"
							value={message.createdAt}
							variant="short"
						/>
					</>
				) : (
					<EmailDate value={message.createdAt} variant="short" />
				)}
			</span>
		</>
	);

	return (
		<li
			className={`email-message ${expanded ? "is-expanded" : "is-collapsed"}`}
			data-message-id={message._id}
		>
			{collapsible ? (
				<button
					type="button"
					className="email-toggle"
					aria-expanded={expanded}
					aria-controls={expanded ? bodyId : undefined}
					onClick={onToggle}
				>
					{header}
				</button>
			) : (
				<div className="email-toggle">{header}</div>
			)}

			{expanded && (
				<div id={bodyId} className="email-message-body">
					<MessageBody message={message} emptyText={emptyText} />
				</div>
			)}
		</li>
	);
};

const Fold = ({ count, onExpand }) => (
	<li>
		<button
			type="button"
			className="email-fold"
			onClick={onExpand}
			aria-label={`Show ${count} older ${count === 1 ? "message" : "messages"}`}
		>
			<span className="email-fold-count" aria-hidden="true">
				{count}
			</span>
			<span className="email-fold-label" aria-hidden="true">
				{count === 1 ? "older message" : "older messages"}
			</span>
		</button>
	</li>
);

/* --------------------------------------------------------------- composer */

/**
 * Mounted only while open, so a sent or discarded reply takes its draft with
 * it and nothing has to be reset by hand.
 */
const Composer = ({
	auth = {},
	token = {},
	recipient,
	defaultSubject = "",
	advancedTextEditor = false,
	onSend,
	onDiscard,
}) => {
	const fieldId = useId();
	const formRef = useRef(null);
	const sendingRef = useRef(false);
	const mountedRef = useRef(false);

	const [subject, setSubject] = useState(defaultSubject);
	// MyTextArea is uncontrolled; this shadow of its value only re-renders the
	// Send button as you type.
	const [bodyMirror, setBodyMirror] = useState("");
	const [isSending, setIsSending] = useState(false);
	const [error, setError] = useState(null);
	const [shaking, setShaking] = useState(false);

	useEffect(() => {
		mountedRef.current = true;
		formRef.current
			?.querySelector("textarea, [contenteditable='true']")
			?.focus();
		return () => {
			mountedRef.current = false;
		};
	}, []);

	const readBody = () => {
		const form = formRef.current;
		if (!form) return "";
		const value = new FormData(form).get(BODY_FIELD);
		return typeof value === "string" ? value : "";
	};

	const fail = (message) => {
		setError(message);
		setShaking(true);
	};

	const submit = async () => {
		if (sendingRef.current) return;

		// Re-read instead of trusting the mirror: a keyboard submit can outrun
		// the input event.
		const text = readBody();
		const cleanSubject = subject.trim();

		if (!hasContent(text, advancedTextEditor)) {
			fail("Write a message before sending.");
			return;
		}
		if (text.length > MAX_TEXT) {
			fail(
				`The message is ${text.length - MAX_TEXT} characters over the ${MAX_TEXT} limit.`,
			);
			return;
		}
		if (!cleanSubject) {
			fail("Add a subject before sending.");
			return;
		}

		sendingRef.current = true;
		setIsSending(true);
		setError(null);

		let result;
		try {
			result = await onSend({ text: text.trim(), subject: cleanSubject });
		} catch (failure) {
			result = { error: failure?.message || "The reply could not be sent." };
		} finally {
			sendingRef.current = false;
		}

		// A successful send closes, and so unmounts, this composer.
		if (!mountedRef.current) return;
		setIsSending(false);
		if (result?.error) fail(result.error);
	};

	const discard = () => {
		if (sendingRef.current) return;
		if (
			hasContent(readBody(), advancedTextEditor) &&
			!window.confirm("Discard this reply? What you wrote will be lost.")
		) {
			return;
		}
		onDiscard();
	};

	const isComposingKey = (event) =>
		event.nativeEvent.isComposing || event.keyCode === 229;

	const handleKeyDown = (event) => {
		if (isComposingKey(event)) return;
		if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
			event.preventDefault();
			submit();
		}
	};

	// Enter in the subject line moves to the body instead of sending.
	const handleSubjectKeyDown = (event) => {
		if (isComposingKey(event)) return;
		if (event.key === "Enter" && !event.metaKey && !event.ctrlKey) {
			event.preventDefault();
			formRef.current
				?.querySelector("textarea, [contenteditable='true']")
				?.focus();
		}
	};

	/*
	 * The rich editor copies its markup into the form field from a
	 * MutationObserver, whose callback runs after this input event. A microtask
	 * queued here runs after that callback, so it reads the synced value; read
	 * straight away, a reply pasted into an empty editor left Send disabled.
	 */
	const syncMirror = () => {
		if (mountedRef.current) setBodyMirror(readBody());
	};

	const canSend =
		!isSending &&
		subject.trim().length > 0 &&
		hasContent(bodyMirror, advancedTextEditor) &&
		bodyMirror.length <= MAX_TEXT;

	return (
		<form
			ref={formRef}
			className={`email-composer${shaking ? " is-shaking" : ""}`}
			onSubmit={(event) => {
				event.preventDefault();
				submit();
			}}
			onInput={() => queueMicrotask(syncMirror)}
			onKeyDown={handleKeyDown}
			onAnimationEnd={() => setShaking(false)}
			aria-label={`Reply to ${recipient.name}`}
			aria-busy={isSending || undefined}
			noValidate
		>
			<div className="d-flex flex-wrap align-items-center gap-2 px-3 py-2 border-bottom small">
				<span className="text-body-secondary">To</span>
				<span className="email-recipient">
					<span className="fw-semibold">{recipient.name}</span>
					<span className="text-body-secondary">{`<${recipient.email}>`}</span>
				</span>
			</div>

			<label className="visually-hidden" htmlFor={`${fieldId}-subject`}>
				Subject
			</label>
			<input
				id={`${fieldId}-subject`}
				name="subject"
				type="text"
				className="form-control email-subject"
				value={subject}
				onChange={(event) => setSubject(event.target.value)}
				onKeyDown={handleSubjectKeyDown}
				maxLength={MAX_SUBJECT}
				placeholder="Subject"
				autoComplete="off"
				disabled={isSending}
				required
			/>

			<div className="px-3 pt-3">
				<label className="visually-hidden" htmlFor={fieldId}>
					Message
				</label>
				<MyTextArea
					auth={auth}
					token={token}
					id={fieldId}
					name={BODY_FIELD}
					advancedTextEditor={advancedTextEditor}
					customPlaceholder={`Write your reply to ${
						firstNameOf(recipient.name) || recipient.email
					}…`}
					charactersLimit={MAX_TEXT}
					isRequired
				/>

				{error && (
					<div
						className="alert alert-danger d-flex align-items-start gap-2 py-2 px-3 small mt-3 mb-0"
						role="alert"
					>
						<i
							className="fa-solid fa-triangle-exclamation align-middle mt-1"
							aria-hidden
						/>
						<span>{error}</span>
					</div>
				)}
			</div>

			<div className="d-flex flex-wrap align-items-center justify-content-between gap-2 px-3 py-3">
				<div className="d-flex align-items-center gap-3">
					<button
						type="submit"
						className="btn btn-secondary btn-sm px-3"
						disabled={!canSend}
					>
						{/* Keyed wrappers: the Font Awesome kit swaps each <i> for an <svg>,
						    so React must replace an element the kit never touched. */}
						{isSending ? (
							<span key="sending">
								<span
									className="spinner-border spinner-border-sm me-2"
									aria-hidden="true"
								/>
								Sending…
							</span>
						) : (
							<span key="send">
								<i
									className="fa-solid fa-paper-plane align-middle me-2"
									aria-hidden
								/>
								Send
							</span>
						)}
					</button>
					<small className="text-body-secondary d-none d-sm-inline">
						<kbd>Ctrl</kbd>
						{" / "}
						<kbd>Cmd</kbd>
						{" + "}
						<kbd>Enter</kbd>
					</small>
				</div>

				<button
					type="button"
					className="btn btn-link btn-sm text-body-secondary text-decoration-none"
					onClick={discard}
					disabled={isSending}
				>
					<i
						className="fa-regular fa-trash-can align-middle me-2"
						aria-hidden
					/>
					Discard
				</button>
			</div>
		</form>
	);
};

/* -------------------------------------------------------------------- box */

const EmailBox = ({
	/** The root email, as `GET /global/contactemails/:id` returns it. */
	email = null,
	/**
	 * Pre-fetched replies (`?parentId=<root>`). Supplying them skips fetching;
	 * after a send the page is refreshed instead of the list being refetched.
	 */
	replies = null,
	/** `{ message }` when the page's own reply fetch failed. */
	repliesError = null,
	/** Session object; `auth.userId` marks which messages are yours. */
	auth = {},
	/** Bearer token for MyTextArea's uploader; rich-mode uploads need it. */
	token = {},
	/** Swaps the composer between MyTextArea's plain textarea and rich editor. */
	advancedTextEditor = false,
	/** Path handed to `fetchurl`, which prepends NEXT_PUBLIC_API_URL. */
	endpoint = "/global/contactemails",
	createEndpoint = "/noadmin/contactemails",
	/** Skip the NEXT_PUBLIC_API_URL prefix, for a same-origin route. */
	isRemote = false,
	/** Override the write, e.g. to call a server action instead. */
	onCreate = null,
	/** Called with the API's created record after a successful send. */
	onPosted = null,

	heading = "",
	headingTag: Heading = "h1",
	/** `[{ text, tone }]`, tone being a Bootstrap theme color. */
	labels = [],
	replySubject = "",
	emptyText = "This message has no text.",
	displayComposer = true,
	/** Turn off when the API already returns decoded text. */
	decodeStoredEntities = true,
	className = "",
}) => {
	const router = useRouter();
	const headingId = useId();
	const rootId = normalizeId(email?._id);
	const isControlled = replies !== null;

	const query =
		!isControlled && rootId && OBJECT_ID.test(rootId)
			? `${endpoint}?parentId=${rootId}&decrypt=true&sort=createdAt&limit=${THREAD_LIMIT}`
			: null;

	const { data, error, isLoading, mutate } = useSWR(
		query,
		(path) => callApi(path, { isRemote }),
		{ revalidateOnFocus: false },
	);

	// Replies sent from here, held until the refreshed list contains them.
	const [sent, setSent] = useState([]);
	// Explicit open/closed choices; everything else falls back to the default.
	const [overrides, setOverrides] = useState(() => new Map());
	const [unfolded, setUnfolded] = useState(false);
	const [composerOpen, setComposerOpen] = useState(false);

	const threadRef = useRef(null);
	const replyButtonRef = useRef(null);
	const returnFocusRef = useRef(false);
	const focusAfterUnfoldRef = useRef(null);
	const mountedRef = useRef(false);

	useEffect(() => {
		mountedRef.current = true;
		return () => {
			mountedRef.current = false;
		};
	}, []);

	// Closing the composer would otherwise drop keyboard focus onto <body>.
	useEffect(() => {
		if (composerOpen || !returnFocusRef.current) return;
		returnFocusRef.current = false;
		replyButtonRef.current?.focus();
	}, [composerOpen]);

	// The fold button disappears once clicked; focus moves to what it revealed.
	useEffect(() => {
		const id = focusAfterUnfoldRef.current;
		if (!unfolded || !id) return;
		focusAfterUnfoldRef.current = null;
		threadRef.current
			?.querySelector(`[data-message-id="${CSS.escape(id)}"] .email-toggle`)
			?.focus();
	}, [unfolded]);

	const owner = useMemo(() => ownerOf(auth), [auth]);

	const root = useMemo(
		() => (email ? toMessage(email, decodeStoredEntities) : null),
		[email, decodeStoredEntities],
	);

	const incoming = useMemo(
		() =>
			rowsOf(isControlled ? replies : data)
				.map((row) => toMessage(row, decodeStoredEntities))
				.filter(
					(message) =>
						message._id &&
						message._id !== rootId &&
						message.parentId === rootId,
				),
		[isControlled, replies, data, decodeStoredEntities, rootId],
	);

	const messages = useMemo(() => {
		const known = new Set(incoming.map((message) => message._id));
		const held = sent.filter(
			(message) =>
				!known.has(message._id) &&
				// An API that answers without an id is matched on the body instead.
				!(
					message._id.startsWith("local_") &&
					incoming.some((other) => other.body === message.body)
				),
		);
		const thread = [...incoming, ...held].sort((a, b) => timeOf(a) - timeOf(b));
		return root ? [root, ...thread] : thread;
	}, [root, incoming, sent]);

	const lastIndex = messages.length - 1;
	const defaultExpanded = (message, index) =>
		message.isUnread || index === lastIndex;
	const isExpanded = (message, index) =>
		overrides.get(message._id) ?? defaultExpanded(message, index);

	const hiddenCount =
		!unfolded && messages.length >= FOLD_MIN
			? messages.length - 1 - KEEP_LATEST
			: 0;
	const allExpanded =
		hiddenCount === 0 &&
		messages.every((message, index) => isExpanded(message, index));

	const toggleMessage = (message, index) => {
		const fallback = defaultExpanded(message, index);
		setOverrides((current) =>
			new Map(current).set(
				message._id,
				!(current.get(message._id) ?? fallback),
			),
		);
	};

	const setAll = (expanded) => {
		setUnfolded(expanded);
		setOverrides(new Map(messages.map((message) => [message._id, expanded])));
	};

	const unfold = () => {
		focusAfterUnfoldRef.current = messages[1]?._id ?? null;
		setUnfolded(true);
	};

	// The session carries a username but no full name, so the composer borrows
	// the name your latest message here was sent under and its initials match.
	const myName = useMemo(() => {
		for (let index = messages.length - 1; index >= 0; index -= 1) {
			if (isOwnMessage(messages[index], owner)) return messages[index].name;
		}
		return authorHandleOf(auth) || "You";
	}, [messages, owner, auth]);

	const rootIsMine = root ? isOwnMessage(root, owner) : false;
	const replyTarget =
		root && !rootIsMine && EMAIL_ADDRESS.test(root.email)
			? { name: root.name, email: root.email }
			: null;

	const sendReply = async ({ text, subject }) => {
		if (!root || !replyTarget) {
			return { error: "This email has no address to reply to." };
		}

		// The rich editor already emits markup; only plain text is converted.
		const html = advancedTextEditor ? String(text) : plainTextToHtml(text);
		const payload = {
			recipients: [`${recipientField(replyTarget.name)}|${replyTarget.email}`],
			text: html,
			subject,
			status: "published",
			postType: root.postType,
			parentId: root._id,
			name: authorHandleOf(auth) || undefined,
			email: owner.email || undefined,
		};

		let created;
		try {
			created = onCreate
				? await onCreate(payload)
				: (
						await callApi(createEndpoint, {
							method: "POST",
							body: payload,
							isRemote,
						})
					)?.data;
		} catch (failure) {
			return { error: failure?.message || "The reply could not be sent." };
		}

		toast.success(`Reply sent to ${replyTarget.name}`);
		if (onPosted) onPosted(created);
		if (!mountedRef.current) return { ok: true };

		const message = toMessage(
			{
				_id: normalizeId(created?._id) || `local_${Date.now()}`,
				parentId: root._id,
				user: normalizeId(created?.user) || owner.id,
				name: created?.name || authorHandleOf(auth) || "You",
				email: created?.email || owner.email,
				recipients: Array.isArray(created?.recipients)
					? created.recipients
					: payload.recipients,
				postType: root.postType,
				// The API answers with the stored, encrypted row; the readable body
				// is the one just written.
				text: html,
				status: "published",
				createdAt: created?.createdAt || new Date().toISOString(),
			},
			false,
		);

		// Like Gmail, the message being answered stays open above the reply.
		const previous = messages[lastIndex];
		if (previous && isExpanded(previous, lastIndex)) {
			setOverrides((current) => new Map(current).set(previous._id, true));
		}

		setSent((current) => [...current, message]);
		returnFocusRef.current = true;
		setComposerOpen(false);

		if (isControlled) router.refresh();
		else mutate();

		return { ok: true };
	};

	if (!root) {
		return (
			<div className="alert alert-warning" role="alert">
				<i
					className="fa-solid fa-triangle-exclamation align-middle me-2"
					aria-hidden
				/>
				EmailBox needs an <code>email</code> to show a thread.
			</div>
		);
	}

	const failure = repliesError?.message || error?.message || null;
	const retry = () => (isControlled ? router.refresh() : mutate());
	const visibleLabels = Array.isArray(labels)
		? labels.filter((label) => label?.text)
		: [];

	const items = [];
	messages.forEach((message, index) => {
		if (hiddenCount && index === 1) {
			items.push(<Fold key="fold" count={hiddenCount} onExpand={unfold} />);
		}
		if (hiddenCount && index >= 1 && index <= hiddenCount) return;

		const isMine = isOwnMessage(message, owner);
		items.push(
			<Message
				key={message._id}
				message={message}
				expanded={isExpanded(message, index)}
				collapsible={messages.length > 1}
				isMine={isMine}
				avatarSrc={authorAvatarOf(auth)}
				toLine={toLineOf(message, isMine)}
				emptyText={emptyText}
				onToggle={() => toggleMessage(message, index)}
			/>,
		);
	});

	return (
		<section
			className={`email-box card ${className}`.trim()}
			aria-labelledby={headingId}
		>
			<style href="email-box" precedence="default">
				{STYLES}
			</style>

			<header className="email-box-header">
				<div className="email-min-w-0">
					<Heading id={headingId} className="h4 mb-2 text-break">
						{heading || "(no subject)"}
					</Heading>
					<div className="d-flex flex-wrap align-items-center gap-2">
						{visibleLabels.map((label, index) => {
							const tone = LABEL_TONES.has(label.tone)
								? label.tone
								: "secondary";
							return (
								<span
									key={`${label.text}-${index}`}
									className={`badge rounded-pill bg-${tone}-subtle text-${tone}-emphasis border border-${tone}-subtle`}
								>
									{label.text}
								</span>
							);
						})}
						<span className="small text-body-secondary">
							{`${messages.length} ${messages.length === 1 ? "message" : "messages"}`}
						</span>
					</div>
				</div>

				{messages.length > 1 && (
					<button
						type="button"
						className="btn btn-sm btn-outline-secondary"
						onClick={() => setAll(!allExpanded)}
					>
						{/* Keyed so a new icon element replaces the old one: the kit's
						    <svg> would ignore a className change on the original <i>. */}
						<span key={allExpanded ? "collapse" : "expand"}>
							<i
								className={`fa-solid ${
									allExpanded ? "fa-angles-up" : "fa-angles-down"
								} align-middle me-2`}
								aria-hidden
							/>
							{allExpanded ? "Collapse all" : "Expand all"}
						</span>
					</button>
				)}
			</header>

			{failure && (
				<div
					className="alert alert-danger d-flex align-items-start gap-2 rounded-0 border-0 border-bottom mb-0"
					role="alert"
				>
					<i
						className="fa-solid fa-circle-exclamation align-middle mt-1"
						aria-hidden
					/>
					<div className="flex-grow-1">
						<p className="mb-2">{`Replies could not be loaded: ${failure}`}</p>
						<button
							type="button"
							className="btn btn-sm btn-outline-danger"
							onClick={retry}
						>
							Retry
						</button>
					</div>
				</div>
			)}

			<ol
				ref={threadRef}
				className="email-thread"
				aria-label="Messages in this conversation"
			>
				{items}
			</ol>

			{isLoading && (
				<p
					className="d-flex align-items-center gap-2 small text-body-secondary px-4 py-3 mb-0 border-top"
					role="status"
				>
					<span
						className="spinner-border spinner-border-sm"
						aria-hidden="true"
					/>
					Loading replies…
				</p>
			)}

			{displayComposer && !rootIsMine && (
				<div className={`email-footer${composerOpen ? "" : " is-idle"}`}>
					{composerOpen && replyTarget ? (
						<>
							<span className="d-none d-sm-inline-flex">
								<EmailAvatar name={myName} src={authorAvatarOf(auth)} mine />
							</span>
							<Composer
								auth={auth}
								token={token}
								recipient={replyTarget}
								defaultSubject={(replySubject || `Re: ${heading}`).slice(
									0,
									MAX_SUBJECT,
								)}
								advancedTextEditor={advancedTextEditor}
								onSend={sendReply}
								onDiscard={() => {
									returnFocusRef.current = true;
									setComposerOpen(false);
								}}
							/>
						</>
					) : (
						<div className="d-flex flex-wrap align-items-center gap-3">
							<button
								ref={replyButtonRef}
								type="button"
								className="btn btn-outline-secondary rounded-pill px-4"
								onClick={() => setComposerOpen(true)}
								disabled={!replyTarget}
							>
								<i
									className="fa-solid fa-reply align-middle me-2"
									aria-hidden
								/>
								Reply
							</button>
							{!replyTarget && (
								<small className="text-body-secondary">
									This sender did not leave a valid email address.
								</small>
							)}
						</div>
					)}
				</div>
			)}
		</section>
	);
};

export default EmailBox;
