"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import he from "he";
import useSWR from "swr";
import { fetchurl } from "@/helpers/setTokenOnServer";
import NumericPagination from "@/layout/numericpagination";
import MyTextArea from "@/components/global/myfinaltextarea";
import { useResolved } from "@/helpers/useresolved";

const MAX_NAME = 80;
const MAX_TITLE = 120;
const MAX_WEBSITE = 200;
const MAX_TEXT = 5000;

const BODY_FIELD = "text";

const STYLES = `
.comment-box .comment-html > :last-child { margin-bottom: 0; }
.comment-box .comment-html p,
.comment-box .comment-html ul,
.comment-box .comment-html ol,
.comment-box .comment-html blockquote,
.comment-box .comment-html pre { margin-bottom: 0.5rem; }
.comment-box .comment-html blockquote {
  border-left: 3px solid var(--bs-border-color);
  padding-left: 0.75rem;
  color: var(--bs-secondary-color);
}
.comment-box .comment-html pre { white-space: pre-wrap; word-break: break-word; }
.comment-box .comment-html img,
.comment-box .comment-html video,
.comment-box .comment-html audio,
.comment-box .comment-html iframe { max-width: 100%; }
.comment-box .comment-html img,
.comment-box .comment-html video { height: auto; }
.comment-box .comment-html audio { width: 100%; }
.comment-box .comment-html figure { margin: 0 0 0.5rem; }
.comment-box .comment-html figcaption {
  font-size: 0.875rem;
  color: var(--bs-secondary-color);
}
.comment-box .comment-html table {
  display: block;
  width: max-content;
  max-width: 100%;
  overflow-x: auto;
  margin-bottom: 0.5rem;
}

.comment-box .card-body + .card-body {
  padding-top: 0;
}

.comment-box .comment-reply-form textarea.form-control {
  height: 5.25rem;
}

.comment-box .pagination {
  --bs-pagination-color: var(--bs-link-color);
  --bs-pagination-hover-color: var(--bs-link-hover-color);
  --bs-pagination-active-bg: var(--bs-primary);
  --bs-pagination-active-border-color: var(--bs-primary);
  --bs-pagination-focus-color: var(--bs-link-hover-color);
  --bs-pagination-focus-box-shadow: 0 0 0 0.25rem rgba(var(--bs-primary-rgb), 0.25);
}
`;

const decodeEntities = (value) => he.decode(String(value ?? ""));

const toRenderableHtml = (stored, decode = true) =>
	decode ? decodeEntities(stored) : String(stored ?? "");

const escapeHtml = (value) =>
	String(value).replace(
		/[<>&"]/g,
		(character) =>
			({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[character],
	);

const plainTextToHtml = (text) =>
	String(text ?? "")
		.split(/\n{2,}/)
		.map((block) => block.trim())
		.filter(Boolean)
		.map((block) => `<p>${escapeHtml(block).replace(/\n/g, "<br />")}</p>`)
		.join("");

const parseUrl = (value) => {
	if (typeof value !== "string" || !value.trim()) return null;
	try {
		return new URL(value.trim());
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

const safeImageUrl = (value) => {
	const raw = String(value ?? "").trim();
	if (!raw) return null;
	if (raw.startsWith("/") && !raw.startsWith("//")) return raw;

	const url = parseUrl(raw);
	return url && url.protocol === "https:" ? url.toString() : null;
};

const normalizeWebsite = (value) => {
	const raw = String(value ?? "").trim();
	if (!raw) return null;

	const candidate = /^[a-z][a-z\d+.-]*:/i.test(raw) ? raw : `https://${raw}`;
	const url = parseUrl(candidate);
	if (!url || !safeLinkUrl(url.toString())) return null;

	return url.hostname.includes(".") ? url.toString() : null;
};

const hostOf = (url) => {
	try {
		return new URL(url).hostname.replace(/^www\./, "");
	} catch {
		return null;
	}
};

const relativeTime = (iso) => {
	const then = new Date(iso).getTime();
	if (!Number.isFinite(then)) return "";

	const diff = Date.now() - then;
	if (diff < 60000) return "just now";

	const minutes = Math.floor(diff / 60000);
	if (minutes < 60) return `${minutes}m ago`;

	const hours = Math.floor(minutes / 60);
	if (hours < 24) return `${hours}h ago`;

	return `${Math.floor(hours / 24)}d ago`;
};

const distinctTitle = (title, html) => {
	const clean = String(title || "").trim();
	if (!clean) return null;

	const body = String(html || "")
		.replace(/<[^>]*>/g, " ")
		.replace(/\s+/g, " ")
		.trim()
		.toLowerCase();

	const echo = clean.replace(/\.{3}$/, "").toLowerCase();
	return body.startsWith(echo) ? null : clean;
};

const normalizeId = (value) => {
	if (value === null || value === undefined || value === "") return null;
	if (typeof value === "object") return value._id ? String(value._id) : null;
	return String(value);
};

const authorHandleOf = (auth) =>
	auth?.username ||
	auth?.name ||
	auth?.user?.username ||
	auth?.user?.name ||
	"";

const authorNameOf = (auth) => authorHandleOf(auth) || "You";

const authorAvatarOf = (auth) =>
	safeImageUrl(
		auth?.files?.avatar?.location?.secure_location ||
			auth?.user?.files?.avatar?.location?.secure_location ||
			auth?.avatar ||
			auth?.image,
	);

export const toComment = (raw, decode) => {
	const user = raw?.user && typeof raw.user === "object" ? raw.user : null;

	const body = raw?.html ?? raw?.text;
	const locked =
		body !== null && body !== undefined && typeof body === "object";

	return {
		_id: String(raw?._id ?? ""),
		parentId: normalizeId(raw?.parentId),
		userId: user?._id ? String(user._id) : null,
		username: user?.username || null,
		name: user?.username || raw?.name || "Anonymous",
		isRegistered: raw?.isRegistered ?? Boolean(user),
		avatarUrl: safeImageUrl(
			raw?.avatarUrl || user?.files?.avatar?.location?.secure_location,
		),
		website: safeLinkUrl(raw?.website),
		title: raw?.title ? decodeEntities(String(raw.title)) : null,
		html: locked ? null : toRenderableHtml(body, decode),
		locked,
		// The API keeps this in step with `likes`, which it never sends out, so
		// everybody can see how many without learning who
		likeCount: Math.max(0, Number(raw?.likeCount) || 0),
		createdAt: raw?.createdAt || null,
	};
};

const toLiker = (raw) => ({
	userId: String(raw?._id ?? ""),
	username: raw?.username || null,
	name: raw?.username || raw?.name || "Someone",
	avatarUrl: safeImageUrl(raw?.files?.avatar?.location?.secure_location),
});

const buildCommentTree = (comments = [], newestFirst = true) => {
	const list = Array.isArray(comments) ? comments : [];
	const byId = new Map(list.map((comment) => [String(comment._id), comment]));
	const childrenByParent = new Map();
	const roots = [];

	for (const comment of list) {
		const selfId = String(comment._id);
		let parentId = comment.parentId;

		const seen = new Set([selfId]);
		let cyclic = false;

		while (parentId && byId.has(parentId)) {
			if (seen.has(parentId)) {
				cyclic = true;
				break;
			}
			seen.add(parentId);
			const grandParentId = byId.get(parentId).parentId;
			if (!grandParentId) break;
			parentId = grandParentId;
		}

		if (cyclic || !parentId || !byId.has(parentId)) {
			roots.push(comment);
			continue;
		}

		if (!childrenByParent.has(parentId)) childrenByParent.set(parentId, []);
		childrenByParent.get(parentId).push(comment);
	}

	const at = (comment) => new Date(comment.createdAt).getTime() || 0;

	return roots
		.sort((a, b) => (newestFirst ? at(b) - at(a) : at(a) - at(b)))
		.map((root) => ({
			...root,
			children: (childrenByParent.get(String(root._id)) || []).sort(
				(a, b) => at(a) - at(b),
			),
		}));
};

const PALETTES = [
	"bg-primary-subtle text-primary-emphasis",
	"bg-info-subtle text-info-emphasis",
	"bg-secondary-subtle text-secondary-emphasis",
];

const initials = (name) => {
	const parts = String(name).trim().split(/\s+/).filter(Boolean);
	if (parts.length === 0) return "?";
	if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
	return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const paletteFor = (name) => {
	let hash = 0;
	const value = String(name);
	for (let i = 0; i < value.length; i++)
		hash = (hash + value.charCodeAt(i)) % 997;
	return PALETTES[hash % PALETTES.length];
};

export const Avatar = ({ name = "", src = null, size = 48 }) => {
	if (src) {
		return (
			<img
				src={src || "/placeholder.svg"}
				alt=""
				width={size}
				height={size}
				loading="lazy"
				decoding="async"
				className="rounded-circle object-fit-cover"
				style={{ width: size, height: size }}
			/>
		);
	}

	return (
		<span
			aria-hidden="true"
			className={`d-inline-flex align-items-center justify-content-center rounded-circle fw-semibold ${paletteFor(name)}`}
			style={{ width: size, height: size, fontSize: size > 40 ? 15 : 13 }}
		>
			{initials(name)}
		</span>
	);
};

const ParseHtml = ({
	text = "",
	classList = "",
	styleList,
	parseAs = "div",
}) => {
	if (!text) return null;

	return React.createElement(parseAs, {
		dangerouslySetInnerHTML: { __html: text },
		className: classList || undefined,
		style: styleList,
	});
};

const Composer = ({
	auth = {},
	token = {},
	onModel = "Blog",
	replyingTo = null,
	isSubmitting = false,
	error = null,
	advancedTextEditor = false,
	header = null,
	onSubmit = () => {},
	onCancel = null,
}) => {
	const fieldId = useId();
	const isAuthed = Boolean(auth?.userId);
	const formRef = useRef(null);

	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [title, setTitle] = useState("");
	const [website, setWebsite] = useState("");

	const [bodyMirror, setBodyMirror] = useState("");
	const [editorNonce, setEditorNonce] = useState(0);

	const readBody = () => {
		const form = formRef.current;
		if (!form) return "";
		const raw = new FormData(form).get(BODY_FIELD);
		return typeof raw === "string" ? raw : "";
	};

	const readJsonField = (suffix) => {
		const form = formRef.current;
		if (!form) return [];
		const raw = new FormData(form).get(`${BODY_FIELD}_${suffix}`);
		try {
			const parsed = JSON.parse(typeof raw === "string" && raw ? raw : "[]");
			return Array.isArray(parsed) ? parsed : [];
		} catch {
			return [];
		}
	};

	const hasBody = (value) =>
		advancedTextEditor
			? value
					.replace(/<[^>]*>/g, " ")
					.replace(/&nbsp;/gi, " ")
					.trim().length > 0
			: value.trim().length > 0;

	const websiteInvalid =
		website.trim().length > 0 && !normalizeWebsite(website);
	const bodyTooLong = bodyMirror.length > MAX_TEXT;
	const canSubmit =
		hasBody(bodyMirror) &&
		!bodyTooLong &&
		(isAuthed || name.trim().length > 0) &&
		!websiteInvalid &&
		!isSubmitting;

	const submit = async () => {
		const text = readBody();
		const ready =
			hasBody(text) &&
			text.length <= MAX_TEXT &&
			(isAuthed || name.trim().length > 0) &&
			!websiteInvalid &&
			!isSubmitting;

		if (!ready) return;

		const posted = await onSubmit({
			text: text.trim(),
			title: title.trim(),
			mentions: readJsonField("users"),
			hashtags: readJsonField("hashtags"),
			extras: readJsonField("files"),
			name: isAuthed ? authorHandleOf(auth) : name.trim(),
			email: isAuthed ? "" : email.trim(),
			website: isAuthed ? "" : normalizeWebsite(website) || "",
		});

		if (posted) {
			setTitle("");
			setBodyMirror("");
			setEditorNonce((current) => current + 1);
		}
	};

	const handleKeyDown = (event) => {
		if (event.nativeEvent.isComposing || event.keyCode === 229) return;
		if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
			event.preventDefault();
			submit();
		}
	};

	return (
		<form
			ref={formRef}
			className={replyingTo ? "mt-2 comment-reply-form" : ""}
			onSubmit={(event) => {
				event.preventDefault();
				submit();
			}}
			onInput={() => setBodyMirror(readBody())}
			onKeyDown={handleKeyDown}
			aria-label={replyingTo ? "Reply to comment" : "Leave a comment"}
		>
			{replyingTo?.liftsTo && (
				<p className="small mb-2">
					<i
						className="fa-solid fa-arrow-turn-up align-middle me-1"
						aria-hidden
						style={{
							transform: "rotate(90deg)",
						}}
					/>
					{`Posts into ${replyingTo.liftsTo}'s thread — replies only nest one level`}
				</p>
			)}

			<div className="card">
				{header && (
					<div className="card-header d-flex align-items-center gap-2 py-3">
						{header}
					</div>
				)}
				<div className="card-body">
					{isAuthed && (
						<div className="d-flex align-items-center gap-2 mb-3">
							<Avatar
								name={authorNameOf(auth)}
								src={authorAvatarOf(auth)}
								size={32}
							/>
							<span className="small">
								Posting as{" "}
								<span className="fw-semibold">{authorNameOf(auth)}</span>
							</span>
						</div>
					)}

					{!isAuthed && (
						<div className="row g-2 mb-2">
							<div className="col-sm-4">
								<label className="visually-hidden" htmlFor={`${fieldId}-name`}>
									Your name
								</label>
								<input
									id={`${fieldId}-name`}
									name="name"
									type="text"
									className="form-control"
									value={name}
									onChange={(event) => setName(event.target.value)}
									placeholder="Name *"
									maxLength={MAX_NAME}
									autoComplete="name"
									required
								/>
							</div>
							<div className="col-sm-4">
								<label className="visually-hidden" htmlFor={`${fieldId}-email`}>
									Your email (optional)
								</label>
								<input
									id={`${fieldId}-email`}
									name="email"
									type="email"
									className="form-control"
									value={email}
									onChange={(event) => setEmail(event.target.value)}
									placeholder="Email (optional)"
									autoComplete="email"
								/>
							</div>
							<div className="col-sm-4">
								<label
									className="visually-hidden"
									htmlFor={`${fieldId}-website`}
								>
									Your website (optional)
								</label>
								<input
									id={`${fieldId}-website`}
									name="website"
									type="text"
									inputMode="url"
									className={`form-control${websiteInvalid ? " is-invalid" : ""}`}
									value={website}
									onChange={(event) => setWebsite(event.target.value)}
									placeholder="Website (optional)"
									maxLength={MAX_WEBSITE}
									autoComplete="url"
									spellCheck="false"
									aria-describedby={
										websiteInvalid ? `${fieldId}-website-error` : undefined
									}
								/>
								{websiteInvalid && (
									<div
										id={`${fieldId}-website-error`}
										className="invalid-feedback"
									>
										Use a full address, like example.com
									</div>
								)}
							</div>
						</div>
					)}

					<label className="visually-hidden" htmlFor={`${fieldId}-title`}>
						Title (optional)
					</label>
					<input
						id={`${fieldId}-title`}
						name="title"
						type="text"
						className="form-control mb-2"
						value={title}
						onChange={(event) => setTitle(event.target.value)}
						placeholder="Title (optional)"
						maxLength={MAX_TITLE}
					/>

					<label className="visually-hidden" htmlFor={fieldId}>
						{replyingTo ? "Write a reply" : "Write a comment"}
					</label>
					<MyTextArea
						key={editorNonce}
						auth={auth}
						token={token}
						id={fieldId}
						name={BODY_FIELD}
						onModel={onModel}
						advancedTextEditor={advancedTextEditor}
						customPlaceholder="Tell us what you think!"
						charactersLimit={MAX_TEXT}
						isRequired
					/>

					{bodyTooLong && (
						<div className="alert alert-danger py-2 px-3 small mb-0">
							<i
								className="fa-solid fa-triangle-exclamation me-2"
								aria-hidden
							/>
							{`${bodyMirror.length - MAX_TEXT} characters over the ${MAX_TEXT} limit`}
						</div>
					)}

					{error && (
						<div className="alert alert-danger py-2 px-3 small mt-3 mb-0">
							<i
								className="fa-solid fa-triangle-exclamation me-2"
								aria-hidden
							/>
							{error}
						</div>
					)}
				</div>

				<div className="card-footer d-flex flex-wrap align-items-center justify-content-between gap-2">
					<small>
						{isAuthed
							? "Signed in — your profile is attached to this comment"
							: "Posting as a guest — no account required"}
					</small>

					<div className="d-flex align-items-center gap-2">
						{onCancel && (
							<button
								type="button"
								className="btn btn-dark btn-sm border border-1"
								onClick={onCancel}
								disabled={isSubmitting}
							>
								Cancel
							</button>
						)}
						<button
							type="submit"
							className="btn btn-secondary btn-sm"
							disabled={!canSubmit}
						>
							{isSubmitting ? (
								<span
									className="spinner-border spinner-border-sm me-1"
									aria-hidden="true"
								/>
							) : (
								<i className="bi bi-send me-1" aria-hidden="true" />
							)}
							{replyingTo ? "Post reply" : "Post comment"}
						</button>
					</div>
				</div>
			</div>
		</form>
	);
};

const ReplyAction = ({
	comment = {},
	isReplying = false,
	isPending = false,
	onReply = () => {},
	replySlot = null,
}) => (
	<div className={`create-child-comment-${comment._id}`}>
		<button
			type="button"
			className="btn btn-link btn-sm p-0"
			onClick={onReply}
			disabled={isPending}
			aria-expanded={isReplying}
			aria-label={
				isReplying
					? `Cancel reply to ${comment.name}`
					: `Reply to ${comment.name}`
			}
		>
			<i className="fa-solid fa-reply align-middle me-1" aria-hidden />
			{isReplying ? `Replying to ${comment.name}` : "Reply"}
		</button>
		{replySlot}
	</div>
);

const LikeAction = ({
	comment = {},
	count = 0,
	isAuthed = false,
	isLiked = false,
	isBusy = false,
	isPending = false,
	error = null,
	likersOpen = false,
	likers = null,
	likersLoading = false,
	likersError = null,
	profileBasePath = null,
	onToggleLike = () => {},
	onToggleLikers = () => {},
}) => {
	const countText = `${count} ${count === 1 ? "like" : "likes"}`;

	// Without an account you get the number and nothing more: no way to like,
	// and no way to find out who did
	if (!isAuthed) {
		return (
			<p className="small text-body-secondary mb-1">
				<i className="fa-regular fa-heart align-middle me-1" aria-hidden />
				{countText}
			</p>
		);
	}

	return (
		<div className="mb-1">
			<div className="d-flex flex-wrap align-items-center gap-3">
				<button
					type="button"
					className={`btn btn-link btn-sm p-0${isLiked ? " text-danger" : ""}`}
					onClick={onToggleLike}
					disabled={isBusy || isPending}
					aria-pressed={isLiked}
					aria-label={
						isLiked ? `Remove your like` : `Like ${comment.name}'s comment`
					}
				>
					<i
						className={`fa-${isLiked ? "solid" : "regular"} fa-heart align-middle me-1`}
						aria-hidden
					/>
					{isBusy ? "Saving…" : isLiked ? "Liked" : "Like"}
				</button>

				{count > 0 ? (
					<button
						type="button"
						className="btn btn-link btn-sm p-0 text-body-secondary"
						onClick={onToggleLikers}
						aria-expanded={likersOpen}
					>
						{likersOpen ? `Hide who liked (${count})` : countText}
					</button>
				) : (
					<span className="small text-body-secondary">{countText}</span>
				)}
			</div>

			{error && (
				<p className="small text-danger mb-0 mt-1" role="alert">
					{error}
				</p>
			)}

			{likersOpen && (
				<div className="mt-2" aria-live="polite">
					{likersLoading && (
						<span className="small text-body-secondary">
							<i
								className="fa-solid fa-spinner fa-spin align-middle me-1"
								aria-hidden
							/>
							Loading who liked this…
						</span>
					)}

					{!likersLoading && likersError && (
						<p className="small text-danger mb-0" role="alert">
							{likersError}
						</p>
					)}

					{!likersLoading && !likersError && (
						<ul className="list-unstyled d-flex flex-wrap gap-3 mb-0">
							{(likers ?? []).map((person) => {
								const href =
									profileBasePath && person.userId && person.username
										? `${profileBasePath}/${person.userId}/${person.username}`
										: null;

								return (
									<li
										className="d-flex align-items-center gap-2"
										key={person.userId}
									>
										<Avatar
											name={person.name}
											src={person.avatarUrl}
											size={24}
										/>
										{href ? (
											<Link href={href} className="small">
												{person.name}
											</Link>
										) : (
											<span className="small">{person.name}</span>
										)}
									</li>
								);
							})}
						</ul>
					)}
				</div>
			)}
		</div>
	);
};

const Row = ({
	comment = {},
	size = 48,
	isReplying = false,
	isPending = false,
	isAuthor = false,
	profileBasePath = null,
	showReply = true,
	onReply = () => {},
	replySlot = null,
	likeSlot = null,
}) => {
	const heading = distinctTitle(comment.title, comment.html);
	const host = comment.website ? hostOf(comment.website) : null;

	const profileHref =
		profileBasePath && comment.userId && comment.username
			? `${profileBasePath}/${comment.userId}/${comment.username}`
			: null;

	const displayName = profileHref ? (
		<Link href={profileHref} className="fw-semibold">
			{comment.name}
		</Link>
	) : (
		<span className="fw-semibold">{comment.name}</span>
	);

	return (
		<div className={`d-flex${isPending ? " opacity-50" : ""}`}>
			<div className="flex-shrink-0">
				<Avatar name={comment.name} src={comment.avatarUrl} size={size} />
			</div>

			<div className="flex-grow-1 ms-3">
				<div className="d-flex flex-wrap align-items-center gap-2">
					{displayName}

					{isAuthor && (
						<span className="badge bg-primary-subtle text-primary-emphasis">
							you
						</span>
					)}

					{!isAuthor && comment.isRegistered && (
						<span className="badge bg-primary-subtle text-primary-emphasis">
							<i className="fa-solid fa-check me-1" aria-hidden />
							registered
						</span>
					)}

					{!isAuthor && !comment.isRegistered && (
						<span className="badge bg-secondary-subtle text-secondary-emphasis">
							guest
						</span>
					)}

					{host && (
						<a
							className="small"
							href={comment.website}
							target="_blank"
							rel="nofollow ugc noopener noreferrer"
						>
							<i className="fa-solid fa-link align-middle" aria-hidden />
							{host}
							<span className="visually-hidden">
								{` (${comment.name}'s website, opens in a new tab)`}
							</span>
						</a>
					)}

					<small className="text-body-secondary">
						{isPending ? "posting…" : relativeTime(comment.createdAt)}
					</small>
				</div>

				<div className="card-text mt-1">
					{heading && <p className="fw-semibold mb-1">{heading}</p>}

					{comment.locked ? (
						<p className="text-body-secondary fst-italic mb-0">
							<i className="fa-solid fa-lock me-1" aria-hidden />
							This comment is encrypted or password protected.
						</p>
					) : (
						<ParseHtml text={comment.html} classList="comment-html" />
					)}

					{likeSlot}

					{showReply && (
						<ReplyAction
							comment={comment}
							isReplying={isReplying}
							isPending={isPending}
							onReply={onReply}
							replySlot={replySlot}
						/>
					)}
				</div>
			</div>
		</div>
	);
};

const INPUT_HEIGHT = "calc(1.5em + 0.75rem + 2px)";

const THREAD_LINES = [
	["col-12", "col-9"],
	["col-11", "col-12", "col-6"],
	["col-8"],
];

const CommentThreadsSkeleton = ({ count = 2 }) => (
	<>
		<span className="visually-hidden">Loading comments…</span>
		{THREAD_LINES.slice(0, count).map((lines, index) => (
			<div className="card mb-3" key={index} aria-hidden="true">
				<div className="card-body placeholder-glow">
					<div className="d-flex">
						<span
							className="placeholder rounded-circle flex-shrink-0"
							style={{ width: 48, height: 48 }}
						/>
						<div className="flex-grow-1 ms-3">
							<div className="d-flex flex-wrap align-items-center gap-2">
								<span className="placeholder col-3" />
								<span
									className="placeholder rounded-pill"
									style={{ width: "4.5rem" }}
								/>
								<span className="placeholder col-1" />
							</div>
							<p className="mt-1 mb-0">
								{lines.map((width, line) => (
									<span key={line} className={`placeholder ${width}`} />
								))}
							</p>
						</div>
					</div>
				</div>
				<div className="card-footer placeholder-glow">
					<span className="placeholder" style={{ width: "3.5rem" }} />
				</div>
			</div>
		))}
	</>
);

const ComposerSkeleton = ({ heading = "Comments", isAuthed = false }) => (
	<div className="card" aria-hidden="true">
		<div className="card-header d-flex align-items-center gap-2 py-3">
			<i className="fa-solid fa-comment" aria-hidden />
			<span className="h6 mb-0">{heading}</span>
			<span className="badge bg-secondary-subtle text-secondary-emphasis rounded-pill">
				…
			</span>
		</div>
		<div className="card-body placeholder-glow">
			{isAuthed ? (
				<div className="d-flex align-items-center gap-2 mb-3">
					<span
						className="placeholder rounded-circle"
						style={{ width: 32, height: 32 }}
					/>
					<span className="placeholder col-3" />
				</div>
			) : (
				<div className="row g-2 mb-2">
					{["name", "email", "website"].map((field) => (
						<div className="col-sm-4" key={field}>
							<span
								className="placeholder d-block rounded"
								style={{ height: INPUT_HEIGHT }}
							/>
						</div>
					))}
				</div>
			)}
			<span
				className="placeholder d-block rounded mb-2"
				style={{ height: INPUT_HEIGHT }}
			/>
			<span
				className="placeholder d-block rounded"
				style={{ height: "8rem" }}
			/>
		</div>
		<div className="card-footer d-flex flex-wrap align-items-center justify-content-between gap-2 placeholder-glow">
			<span className="placeholder col-5" />
			<span
				className="btn btn-secondary btn-sm disabled placeholder"
				style={{ width: "7.5rem" }}
			/>
		</div>
	</div>
);

export const CommentBoxSkeleton = ({
	auth = {},
	heading = "Comments",
	displayComposer = true,
	threads = 2,
	className = "",
}) => (
	<section className={`comment-box ${className}`.trim()}>
		{displayComposer ? (
			<div className="mb-4">
				<ComposerSkeleton heading={heading} isAuthed={Boolean(auth?.userId)} />
			</div>
		) : (
			<div className="d-flex align-items-center gap-2 mb-3" aria-hidden="true">
				<i className="fa-solid fa-comment" aria-hidden />
				<span className="h6 mb-0">{heading}</span>
			</div>
		)}
		<CommentThreadsSkeleton count={threads} />
	</section>
);

const API_BASE = process.env.NEXT_PUBLIC_API_URL;

const resolveUrl = (path, isRemote) =>
	isRemote ? path : `${API_BASE ?? ""}${path}`;

const assertUsableBase = (path) => {
	if (!API_BASE) {
		throw new Error(
			`NEXT_PUBLIC_API_URL is not set, so this request would go to "undefined${path}". ` +
				"Set it, or pass isRemote for a same-origin route.",
		);
	}

	if (!/^https?:\/\//i.test(API_BASE)) {
		throw new Error(
			`NEXT_PUBLIC_API_URL is "${API_BASE}", which has no http(s):// scheme, so ` +
				`"${API_BASE}${path}" resolves against this site's own origin instead of the API. ` +
				`Set it to "https://${API_BASE.replace(/^\/+/, "")}".`,
		);
	}
};

const callApi = async (
	path,
	{ method = "GET", body = null, isRemote = false } = {},
) => {
	if (!isRemote) assertUsableBase(path);

	const url = resolveUrl(path, isRemote);
	const payload = await fetchurl(
		path,
		method,
		"no-cache",
		body,
		undefined,
		false,
		isRemote,
	);

	if (payload instanceof Error) {
		console.error(
			`[CommentBox] ${method} ${url} did not return JSON.`,
			payload,
		);
		throw new Error(
			`${method} ${url} did not answer with JSON. Check that the path exists and accepts ${method}.`,
		);
	}

	if (
		payload?.success === false ||
		payload?.status === "error" ||
		payload?.error
	) {
		const detail = payload.message || payload.error;
		throw new Error(
			typeof detail === "string" && detail
				? detail
				: `${method} ${url} failed.`,
		);
	}

	return payload;
};

const rowsOf = (payload) => {
	if (Array.isArray(payload)) return payload;
	if (Array.isArray(payload?.comments)) return payload.comments;
	if (Array.isArray(payload?.data)) return payload.data;
	return [];
};

const sameComment = (a, b) =>
	a.name === b.name && a.parentId === b.parentId && a.html === b.html;

const CommentBox = ({
	resourceId = null,
	onModel = "Blog",
	postType = "comment",
	parentId: rootParentId = null,
	advancedTextEditor = false,
	token = {},
	auth = {},

	endpoint = "/global/comments",
	createEndpoint = null,
	likesEndpoint = "/protected/comments",
	displayLikes = true,
	isRemote = false,
	comments = null,
	onCreate = null,
	onPosted = null,

	searchParams = null,

	heading = "Comments",
	emptyText = "No comments yet. Be the first to comment.",
	pageSize = 5,
	siblings = 1,
	displayPagination = true,
	displayComposer = true,
	newestFirst = true,
	profileBasePath = null,
	decodeStoredEntities = true,
	className = "",
}) => {
	const initialComments = useResolved(comments);
	const [replyingToId, setReplyingToId] = useState(null);
	const [footerReplyId, setFooterReplyId] = useState(null);
	const [pending, setPending] = useState([]);
	const [local, setLocal] = useState([]);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [submitError, setSubmitError] = useState(null);
	const [notice, setNotice] = useState(null);
	// Keyed by comment id: what this viewer's like looks like after they acted
	// on it, which wins over the number the list was loaded with
	const [likeOverrides, setLikeOverrides] = useState({});
	const [likeBusyId, setLikeBusyId] = useState(null);
	const [likeErrors, setLikeErrors] = useState({});
	const [likersFor, setLikersFor] = useState(null);
	const listRef = useRef(null);

	const router = useRouter();
	const hookParams = useSearchParams();

	const params = useMemo(
		() => searchParams ?? Object.fromEntries(hookParams.entries()),
		[searchParams, hookParams],
	);

	const limit = Math.max(1, Number(params.limit) || pageSize);
	const isControlled = initialComments !== null;
	const writePath =
		createEndpoint || `${endpoint}/${encodeURIComponent(resourceId)}`;

	const query = resourceId
		? `${endpoint}?resourceId=${encodeURIComponent(resourceId)}` +
			`&postType=${encodeURIComponent(postType)}&decrypt=true&limit=100&sort=-createdAt`
		: null;

	const { data, error, isLoading, mutate } = useSWR(
		isControlled ? null : query,
		(path) => callApi(path, { isRemote }),
		{ revalidateOnFocus: false },
	);

	// Only a signed-in reader may like, so only they need to know which of
	// these are already theirs. One request covers the whole thread.
	const isAuthed = Boolean(auth?.userId);

	const myLikesQuery =
		displayLikes && isAuthed && resourceId
			? `${likesEndpoint}/mylikes?resourceId=${encodeURIComponent(resourceId)}` +
				`&postType=${encodeURIComponent(postType)}`
			: null;

	const { data: myLikes, mutate: mutateMyLikes } = useSWR(
		myLikesQuery,
		(path) => callApi(path),
		{ revalidateOnFocus: false },
	);

	// Loaded only once a reader opens "who liked this", never up front
	const likersQuery = likersFor
		? `${likesEndpoint}/${encodeURIComponent(likersFor)}/likes`
		: null;

	const {
		data: likersData,
		error: likersFailure,
		isLoading: likersLoading,
		mutate: mutateLikers,
	} = useSWR(likersQuery, (path) => callApi(path), {
		revalidateOnFocus: false,
	});

	const likers = useMemo(
		() => (Array.isArray(likersData?.data) ? likersData.data.map(toLiker) : []),
		[likersData],
	);

	const rows = useMemo(
		() => rowsOf(isControlled ? initialComments : data),
		[isControlled, initialComments, data],
	);

	const normalized = useMemo(
		() => rows.map((row) => toComment(row, decodeStoredEntities)),
		[rows, decodeStoredEntities],
	);

	const all = useMemo(
		() => [...normalized, ...local, ...pending],
		[normalized, local, pending],
	);
	const threads = useMemo(
		() => buildCommentTree(all, newestFirst),
		[all, newestFirst],
	);

	const pendingIds = useMemo(
		() => new Set(pending.map((row) => row._id)),
		[pending],
	);

	const totalPages = Math.max(1, Math.ceil(threads.length / limit));
	const currentPage = Math.min(
		Math.max(1, Number(params.page) || 1),
		totalPages,
	);
	const start = (currentPage - 1) * limit;
	const visible = displayPagination
		? threads.slice(start, start + limit)
		: threads;

	const pagerParams = useMemo(
		() => ({ ...params, page: String(currentPage), limit: String(limit) }),
		[params, currentPage, limit],
	);

	useEffect(() => {
		setLocal([]);
	}, [resourceId]);

	useEffect(() => {
		setLocal((current) => {
			if (current.length === 0) return current;

			const next = current.filter(
				(row) =>
					!normalized.some(
						(incoming) =>
							incoming._id === row._id || sameComment(incoming, row),
					),
			);

			return next.length === current.length ? current : next;
		});
	}, [normalized]);

	const showFirstPage = () => {
		if (currentPage === 1) return;
		const next = new URLSearchParams(params);
		next.set("page", "1");
		router.push(`?${next.toString()}`, { scroll: false });
	};

	const bodyHtmlOf = (text) =>
		advancedTextEditor ? String(text ?? "") : plainTextToHtml(text);

	const submit = async (parentId, values) => {
		setIsSubmitting(true);
		setSubmitError(null);

		const draft = {
			_id: `pending_${Date.now()}`,
			parentId: parentId || null,
			userId: auth?.userId || null,
			username: auth?.username || null,
			name: auth?.userId ? authorNameOf(auth) : values.name,
			isRegistered: Boolean(auth?.userId),
			avatarUrl: auth?.userId ? authorAvatarOf(auth) : null,
			website: null,
			title: values.title || null,
			html: bodyHtmlOf(values.text),
			locked: false,
			createdAt: new Date().toISOString(),
		};

		setPending((current) => [...current, draft]);

		try {
			const payload = {
				...values,
				text: bodyHtmlOf(values.text),
				resourceId,
				parentId: parentId || null,
				postType,
				onModel,
				user: auth?.userId || undefined,
			};

			let created = null;

			if (onCreate) {
				created = await onCreate(payload);
			} else {
				const body = await callApi(writePath, {
					method: "POST",
					body: payload,
					isRemote,
				});
				created = body?.comment ?? body?.data ?? body;
			}

			const createdId = created?._id ? String(created._id) : null;
			const fresh = isControlled ? null : await mutate();

			if (isControlled) {
				setLocal((current) => [
					...current,
					createdId
						? toComment(created, decodeStoredEntities)
						: { ...draft, _id: `local_${draft._id}` },
				]);
			} else if (
				fresh &&
				createdId &&
				!rowsOf(fresh).some((row) => String(row._id) === createdId)
			) {
				setNotice(
					"The API accepted this comment, but it is not in the refreshed list yet. It may be held for moderation or stored without a link to this post.",
				);
			}

			setReplyingToId(null);
			if (!parentId) showFirstPage();
			if (onPosted) onPosted(created);
			return true;
		} catch (failure) {
			setSubmitError(failure.message);
			return false;
		} finally {
			setPending((current) => current.filter((row) => row._id !== draft._id));
			setIsSubmitting(false);
		}
	};

	const likedIds = useMemo(() => {
		const ids = new Set(
			(Array.isArray(myLikes?.data) ? myLikes.data : []).map(String),
		);

		for (const [id, state] of Object.entries(likeOverrides)) {
			if (state.liked) ids.add(id);
			else ids.delete(id);
		}

		return ids;
	}, [myLikes, likeOverrides]);

	const likeCountOf = (comment) =>
		likeOverrides[comment._id]?.likeCount ?? comment.likeCount ?? 0;

	const setLikeError = (id, message) =>
		setLikeErrors((current) => {
			if (!message) {
				if (!(id in current)) return current;
				const next = { ...current };
				delete next[id];
				return next;
			}
			return { ...current, [id]: message };
		});

	const toggleLike = async (comment) => {
		const id = comment._id;
		if (!isAuthed || likeBusyId || pendingIds.has(id)) return;

		const wasLiked = likedIds.has(id);
		const wasCount = likeCountOf(comment);

		setLikeBusyId(id);
		setLikeError(id, null);
		setLikeOverrides((current) => ({
			...current,
			[id]: {
				liked: !wasLiked,
				likeCount: Math.max(0, wasCount + (wasLiked ? -1 : 1)),
			},
		}));

		try {
			const body = await callApi(
				`${likesEndpoint}/${encodeURIComponent(id)}/${
					wasLiked ? "unlikeit" : "likeit"
				}`,
				{ method: "PUT", body: {} },
			);

			// Trust the count the API answers with over the guess above
			const saved = Number(body?.data?.likeCount);
			setLikeOverrides((current) => ({
				...current,
				[id]: {
					liked: !wasLiked,
					likeCount: Number.isFinite(saved)
						? Math.max(0, saved)
						: (current[id]?.likeCount ?? 0),
				},
			}));

			if (likersFor === id) mutateLikers();
		} catch (failure) {
			// Drop the guess so the server's numbers show again, and re-read this
			// viewer's likes: a rejection usually means the two had drifted apart
			setLikeOverrides((current) => {
				const next = { ...current };
				delete next[id];
				return next;
			});
			setLikeError(id, failure.message);
			mutateMyLikes();
		} finally {
			setLikeBusyId(null);
		}
	};

	const toggleLikers = (id) => {
		setLikersFor((current) => (current === id ? null : id));
	};

	const toggleReply = (id, inFooter = false) => {
		const opening = replyingToId !== id;
		setSubmitError(null);
		setReplyingToId(opening ? id : null);
		setFooterReplyId(opening && inFooter ? id : null);
	};

	const composerFor = (comment, thread) =>
		replyingToId === comment._id ? (
			<Composer
				auth={auth}
				token={token}
				onModel={onModel}
				advancedTextEditor={advancedTextEditor}
				replyingTo={{
					name: comment.name,
					liftsTo: comment._id === thread._id ? null : thread.name,
				}}
				isSubmitting={isSubmitting}
				error={submitError}
				onCancel={() => setReplyingToId(null)}
				onSubmit={(values) => submit(comment._id, values)}
			/>
		) : null;

	const likeFor = (comment) =>
		displayLikes && !pendingIds.has(comment._id) ? (
			<LikeAction
				comment={comment}
				count={likeCountOf(comment)}
				isAuthed={isAuthed}
				isLiked={likedIds.has(comment._id)}
				isBusy={likeBusyId === comment._id}
				error={likeErrors[comment._id] ?? null}
				likersOpen={likersFor === comment._id}
				likers={likers}
				likersLoading={likersLoading}
				likersError={likersFailure?.message ?? null}
				profileBasePath={profileBasePath}
				onToggleLike={() => toggleLike(comment)}
				onToggleLikers={() => toggleLikers(comment._id)}
			/>
		) : null;

	const rowProps = (comment, thread, size) => ({
		comment,
		size,
		isAuthor: Boolean(auth?.userId) && comment.userId === auth.userId,
		isReplying: replyingToId === comment._id,
		isPending: pendingIds.has(comment._id),
		profileBasePath,
		onReply: () =>
			toggleReply(
				comment._id,
				comment._id === thread._id && thread.children.length === 0,
			),
		replySlot: composerFor(comment, thread),
		likeSlot: likeFor(comment),
	});

	if (!resourceId) {
		return (
			<div className="alert alert-warning" role="alert">
				<i className="fa-solid fa-triangle-exclamation me-2" aria-hidden />
				CommentBox needs a <code>resourceId</code> to load comments.
			</div>
		);
	}

	const headingRow = (
		<>
			<i className="fa-solid fa-comment" aria-hidden />
			<h2 className="h6 mb-0">{heading}</h2>
			<span className="badge bg-secondary-subtle text-secondary-emphasis rounded-pill">
				<span aria-hidden="true">{isLoading ? "…" : all.length}</span>
				<span className="visually-hidden">
					{isLoading
						? "Loading comments"
						: `${all.length} ${all.length === 1 ? "comment" : "comments"}`}
				</span>
			</span>
		</>
	);

	return (
		<section className={`comment-box ${className}`.trim()} ref={listRef}>
			<style href="comment-box" precedence="default">
				{STYLES}
			</style>

			{displayComposer ? (
				<div className="mb-4">
					<Composer
						auth={auth}
						token={token}
						onModel={onModel}
						advancedTextEditor={advancedTextEditor}
						header={headingRow}
						isSubmitting={isSubmitting && replyingToId === null}
						error={replyingToId === null ? submitError : null}
						onSubmit={(values) => submit(rootParentId, values)}
					/>
				</div>
			) : (
				<div className="d-flex align-items-center gap-2 mb-3">{headingRow}</div>
			)}

			{notice && (
				<div className="alert alert-warning alert-dismissible d-flex align-items-start gap-2">
					<i className="fa-solid fa-triangle-exclamation mt-1" aria-hidden />
					<p className="mb-0">{notice}</p>
					<button
						type="button"
						className="btn-close"
						aria-label="Dismiss"
						onClick={() => setNotice(null)}
					/>
				</div>
			)}

			<div aria-live="polite">
				{isLoading && <CommentThreadsSkeleton />}

				{error && (
					<div className="alert alert-danger d-flex align-items-start gap-2">
						<i className="fa-solid fa-octagon-exclamation mt-1" aria-hidden />
						<div className="flex-grow-1">
							<p className="mb-2">{error.message}</p>
							<button
								type="button"
								className="btn btn-sm btn-outline-danger"
								onClick={() => mutate()}
							>
								Retry
							</button>
						</div>
					</div>
				)}

				{!isLoading && !error && threads.length === 0 && (
					<div className="card mb-3">
						<div className="card-body text-center py-5">
							<i className="fa-regular fa-comment-dots fs-3" aria-hidden />
							<p className="mt-2 mb-0">{emptyText}</p>
						</div>
					</div>
				)}
			</div>

			{visible.map((thread) => {
				const rootProps = rowProps(thread, thread, 48);
				const hasReplies = thread.children.length > 0;

				const replyInFooter =
					replyingToId === thread._id
						? footerReplyId === thread._id
						: !hasReplies;

				return (
					<article className="card mb-3" key={thread._id}>
						<div className={replyInFooter ? "card-body" : "card-header py-3"}>
							<Row {...rootProps} showReply={!replyInFooter} />
						</div>

						{hasReplies && (
							<div className="card-body">
								<div className="d-flex flex-column gap-4">
									{thread.children.map((child) => (
										<Row key={child._id} {...rowProps(child, thread, 40)} />
									))}
								</div>
							</div>
						)}

						{replyInFooter && (
							<div className="card-footer">
								<ReplyAction {...rootProps} />
							</div>
						)}
					</article>
				);
			})}

			{displayPagination && threads.length > 0 && (
				<div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-3">
					<small className="text-body-secondary">
						{`Showing ${start + 1}–${Math.min(start + limit, threads.length)} of ${
							threads.length
						} ${threads.length === 1 ? "thread" : "threads"}`}
					</small>
					<NumericPagination
						totalPages={totalPages}
						searchParams={pagerParams}
						siblings={siblings}
					/>
				</div>
			)}
		</section>
	);
};

export default CommentBox;
