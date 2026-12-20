"use client";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { fetchurl } from "@/helpers/setTokenOnServer";
import { unfurlUrl } from "@/helpers/unfurl";
import {
	BootstrapModal,
	ModalSpinner,
	Pagination,
} from "@/components/global/filemanagerui";
import { fileNameOf, fileUrlOf } from "@/helpers/filemanagerhelpers";

const escapeHtml = (s) => {
	return String(s).replace(/[&<>"']/g, (c) => {
		return {
			"&": "&amp;",
			"<": "&lt;",
			">": "&gt;",
			'"': "&quot;",
			"'": "&#39;",
		}[c];
	});
};

// A mention renders as <a href="/profile/<id>/<username>">, so the id survives
// even when the markup loses its data-* attributes on the way to the database.
const PROFILE_HREF_RE = /\/profile\/([^/?#"']+)(?:\/([^/?#"']*))?/;

const safeDecode = (s) => {
	try {
		return decodeURIComponent(s);
	} catch (_) {
		return s;
	}
};

// Same file under http/https, with or without a query string or trailing slash.
const normalizeFileUrl = (url) =>
	String(url || "")
		.trim()
		.replace(/^https?:/i, "")
		.split(/[?#]/)[0]
		.replace(/\/+$/, "")
		.toLowerCase();

// Seeding paints content into the editor and fills the hidden fields, so it
// runs before the browser paints. There is no DOM to seed while rendering on
// the server, where useLayoutEffect would only warn.
const useIsomorphicLayoutEffect =
	typeof window !== "undefined" ? useLayoutEffect : useEffect;

// The hidden fields are written straight to the DOM rather than through React
// state: `new FormData(form)` reads the DOM, and a state update queued by the
// last edit may not have been flushed by the time the submit handler runs.
const writeField = (ref, value) => {
	if (ref.current && ref.current.value !== value) ref.current.value = value;
};

const ICON_PATHS = {
	// paperclip
	paperclip:
		"M18.5 6.5l-8.6 8.6a2 2 0 1 0 2.8 2.8l8.1-8.1a4 4 0 1 0-5.7-5.7l-8.1 8.1a6 6 0 1 0 8.5 8.5l7.6-7.6",
	// circled user
	user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0 2c-3.3 0-6 2.2-6 5v1h12v-1c0-2.8-2.7-5-6-5z",
	// music note
	music:
		"M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm12-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",
	// x mark
	xmark: "M6 6l12 12M18 6L6 18",
	// warning triangle
	warning: "M12 3L2 21h20L12 3zm0 7v5m0 3v.01",
	// trash can
	trash: "M4 7h16M9 7V4h6v3m-8 0l1 13h8l1-13",
};

// `filled` icons use the path as a fill shape; the rest render as strokes.
const iconSvg = (name, filled = name === "user") => {
	const p = ICON_PATHS[name] || ICON_PATHS.paperclip;
	return (
		'<svg class="editor-icon" viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" focusable="false" ' +
		(filled
			? 'fill="currentColor"'
			: 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"') +
		'><path d="' +
		p +
		'"/></svg>'
	);
};

const guessKind = (url, mime) => {
	const u = (url || "").toLowerCase();
	if (mime) {
		if (mime.indexOf("image") === 0) return "image";
		if (mime.indexOf("video") === 0) return "video";
		if (mime.indexOf("audio") === 0) return "audio";
	}
	if (/\.(png|jpe?g|gif|webp|svg|bmp)(\?|$)/.test(u)) return "image";
	if (/\.(mp4|webm|ogg|mov)(\?|$)/.test(u)) return "video";
	if (/\.(mp3|wav|m4a|aac|flac)(\?|$)/.test(u)) return "audio";
	return "file";
};

const extractUploadUrl = (data) => {
	if (!data || typeof data !== "object") return null;
	const candidates = [
		data.url,
		data.secure_url,
		data.location,
		data.secure_location,
		data.data && data.data.url,
		data.data && data.data.secure_location,
		data.data && data.data.location && data.data.location.secure_location,
		data.file && data.file.url,
	];
	for (let i = 0; i < candidates.length; i++) {
		if (typeof candidates[i] === "string" && candidates[i])
			return candidates[i];
	}
	return null;
};

// Device uploads only land in `text_files` when the uploader hands back the
// stored document's id, so every shape the endpoint may answer with is probed.
const extractUploadFileId = (data) => {
	if (!data || typeof data !== "object") return "";
	const candidates = [
		data._id,
		data.id,
		data.fileId,
		data.data && data.data._id,
		data.data && data.data.id,
		data.file && data.file._id,
		data.file && data.file.id,
		data.data && data.data.file && data.data.file._id,
	];
	for (let i = 0; i < candidates.length; i++) {
		const candidate = candidates[i];
		if (typeof candidate === "string" && candidate) return candidate;
		if (typeof candidate === "number") return String(candidate);
	}
	return "";
};

const uploadFileToServer = (
	file,
	filename,
	{ onProgress, onUploaded },
	auth = {},
	token = {},
	onModel = "Blog",
) => {
	const xhr = new XMLHttpRequest();
	const res = new Promise((resolve, reject) => {
		const formData = new FormData();
		formData.append("userId", auth?.userId);
		formData.append("username", auth?.username);
		formData.append("userEmail", auth?.email);
		formData.append("onModel", onModel);
		formData.append("file", file, filename);
		formData.append("album", "posts");

		xhr.upload.addEventListener("progress", (event) => {
			if (event.lengthComputable) {
				onProgress(Math.round((event.loaded * 100) / event.total));
			}
		});

		xhr.upload.addEventListener("load", () => {
			onProgress(100);
			if (onUploaded) onUploaded();
		});

		xhr.addEventListener("load", () => {
			if (xhr.status >= 200 && xhr.status < 300) {
				try {
					resolve(JSON.parse(xhr.responseText));
				} catch (_) {
					reject(
						new Error("Upload succeeded but the response was not valid JSON"),
					);
				}
			} else {
				reject(
					new Error(
						`Upload failed with status ${xhr.status}: ${xhr.statusText}`,
					),
				);
			}
		});

		xhr.addEventListener("error", () =>
			reject(new Error("Network error during upload")),
		);
		xhr.addEventListener("abort", () =>
			reject(
				Object.assign(new Error("Upload aborted"), { name: "AbortError" }),
			),
		);
		xhr.addEventListener("timeout", () =>
			reject(new Error("Upload timed out")),
		);

		xhr.open(
			"PUT",
			`${process.env.NEXT_PUBLIC_FILE_UPLOADER_URL}/uploads/uploadobject`,
		);
		xhr.setRequestHeader("Authorization", `Bearer ${token?.value}`);
		xhr.send(formData);
	});

	return { res, xhr };
};

const generateUploadId = () => Math.random().toString(36).slice(2, 9);

// Captions read as labels, not filenames, so drop a trailing extension —
// "Screaming Skull.jfif" becomes "Screaming Skull". Titles without one
// ("Crimson Desert") are left alone, and a name that is nothing but an
// extension keeps its text rather than collapsing to an empty caption.
const captionTextOf = (name) => {
	const label = (name || "").trim();
	const stripped = label.replace(/\.[A-Za-z0-9]{2,5}$/, "").trim();
	return stripped || label;
};

const fileIdOf = (item) => {
	if (!item || typeof item !== "object") return "";
	const id = item._id || item.id || (item.location && item.location._id) || "";
	return id ? String(id) : "";
};

const userAvatarOf = (user) => {
	try {
		return user.files.avatar.location.secure_location || "";
	} catch (_) {
		return "";
	}
};

const profileHref = (id, username) =>
	"/profile/" +
	encodeURIComponent(String(id)) +
	"/" +
	encodeURIComponent(String(username || ""));

const BLOCK_TAGS = [
	"P",
	"H1",
	"H2",
	"H3",
	"H4",
	"H5",
	"H6",
	"BLOCKQUOTE",
	"PRE",
	"DIV",
	"LI",
];

// Collapses whatever was typed into a clean, de-duplicated token list.
const normalizeTokens = (value) =>
	Array.from(
		new Set(
			String(value || "")
				.split(/\s+/)
				.filter(Boolean),
		),
	).join(" ");

const setOrRemoveAttr = (el, attr, value) => {
	if (value) el.setAttribute(attr, value);
	else el.removeAttribute(attr);
};

const MEDIA_TAGS = ["IMG", "VIDEO", "AUDIO"];

// Classes a media wrapper cannot work without. The classes dialog hides them
// and always writes them back, so custom classes only ever add to them.
const PROTECTED_CLASSES = {
	figure: ["figure"],
	gallery: ["row"],
	carousel: ["carousel", "slide"],
};

const MEDIA_LABELS = {
	image: "Image",
	video: "Video",
	audio: "Audio",
	gallery: "Gallery",
	carousel: "Carousel",
};

const mediaKindOf = (el) =>
	el.tagName === "IMG" ? "image" : el.tagName === "VIDEO" ? "video" : "audio";

// A gallery is a Bootstrap row whose tiles are <figure>s holding images.
const isGalleryRow = (el) =>
	!!el &&
	el.tagName === "DIV" &&
	el.classList.contains("row") &&
	!!el.querySelector(":scope > figure img");

const singleMediaOf = (figure) =>
	figure.querySelector(":scope > img, :scope > video, :scope > audio");

const classesWithout = (el, keep) =>
	(el.getAttribute("class") || "")
		.split(/\s+/)
		.filter((c) => c && keep.indexOf(c) === -1)
		.join(" ");

const BLOCK_MENU_ITEMS = [
	{ tag: "p", label: "Paragraph", icon: "fa-paragraph", hint: "Default" },
	{ tag: "h1", label: "Heading 1", icon: "fa-heading" },
	{ tag: "h2", label: "Heading 2", icon: "fa-heading" },
	{ tag: "h3", label: "Heading 3", icon: "fa-heading" },
	{ tag: "h4", label: "Heading 4", icon: "fa-heading" },
	{ tag: "h5", label: "Heading 5", icon: "fa-heading" },
	{ tag: "h6", label: "Heading 6", icon: "fa-heading" },
	{ tag: "ul", label: "Bulleted list", icon: "fa-list-ul" },
	{ tag: "ol", label: "Numbered list", icon: "fa-list-ol" },
	{ tag: "blockquote", label: "Quote", icon: "fa-quote-left" },
	{ tag: "pre", label: "Code block", icon: "fa-code" },
];

// Styling for the block handle, the drop indicator and the block being
// dragged. Everything here targets chrome the component renders itself.
const BLOCK_DND_CSS = `
.editor-block-handle {
  position: absolute;
  left: 2px;
  z-index: 5;
  transform: translateY(-50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  width: 20px;
}
.editor-block-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 16px;
  padding: 0;
  font-size: 10px;
  line-height: 1;
  color: var(--bs-secondary-color, #6c757d);
  background: var(--bs-body-bg, #fff);
  border: 1px solid var(--bs-border-color, #dee2e6);
  border-radius: 3px;
  cursor: pointer;
}
.editor-block-btn:hover:not(:disabled),
.editor-block-btn:focus-visible {
  color: var(--bs-body-color, #212529);
  border-color: var(--bs-secondary-color, #6c757d);
}
.editor-block-btn:disabled {
  opacity: 0.35;
  cursor: default;
}
.editor-block-grip {
  height: 22px;
  font-size: 11px;
  cursor: grab;
  touch-action: none;
}
.editor-block-grip:active {
  cursor: grabbing;
}
.editor-block-drop {
  position: absolute;
  left: 12px;
  right: 12px;
  height: 2px;
  margin-top: -1px;
  z-index: 6;
  pointer-events: none;
  background: var(--bs-primary, #0d6efd);
  border-radius: 2px;
}
.editor-surface a {
  color: #0d6efd;
  text-decoration: underline !important;
}
.editor-link-tip {
  position: absolute;
  z-index: 7;
  max-width: min(420px, calc(100% - 8px));
  padding: 2px 8px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--bs-body-color, #212529);
  background: var(--bs-tertiary-bg, #f8f9fa);
  border: 1px solid var(--bs-border-color, #dee2e6);
  border-radius: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  pointer-events: none;
}
.editor-media-outline {
  position: absolute;
  z-index: 4;
  pointer-events: none;
  outline: 2px solid var(--bs-primary, #0d6efd);
  outline-offset: 2px;
  border-radius: 4px;
}
.editor-media-outline-label {
  position: absolute;
  top: 4px;
  left: 4px;
  padding: 1px 6px;
  font-size: 12px;
  line-height: 1.5;
  color: #fff;
  background: var(--bs-primary, #0d6efd);
  border-radius: 3px;
  white-space: nowrap;
}
.editor-surface [data-block-dragging] {
  opacity: 0.45;
  outline: 2px dashed var(--bs-primary, #0d6efd);
  outline-offset: 2px;
}
body.editor-block-dragging {
  cursor: grabbing;
  user-select: none;
}
.editor-surface .carousel-caption,
.editor-surface .carousel-caption * {
  z-index: 3;
  user-select: none;
}
/* Image captions match the carousel's: labels, not editable text, so a
   drag-select across the post never reaches into one. */
.editor-surface .figure-caption,
.editor-surface .figure-caption * {
  user-select: none;
}
`;

// `charactersLimit` falls back to this sentinel, which the footer reads as
// "no practical limit" and renders as a running total instead of "used / allowed".
const NO_CHARACTER_LIMIT = 99999;

// Counts what the writer sees rather than the markup that carries it, so tags,
// attributes and entities never inflate the number.
const countCharacters = (node) => (node.textContent || "").length;

const MyTextArea = ({
	auth = {},
	token = {},
	id = "",
	name = "",
	defaultValue = "",
	// The files the record already has embedded. Only needed on an edit form:
	// the API strips data-* attributes on write, so the ids are matched back to
	// the surviving <img>/<a> URLs instead of being read off the markup.
	defaultFiles = [],
	onModel = "Blog",
	advancedTextEditor = true,
	customPlaceholder = "Share something new. Now with #hashtags support, YAY!!!",
	charactersLimit = NO_CHARACTER_LIMIT,
	isRequired = false,
}) => {
	const editorRef = useRef(null);
	const wrapperRef = useRef(null);
	const fileInputRef = useRef(null);
	const savedRangeRef = useRef(null);
	const newBlockRef = useRef(null);
	const hiddenFieldRef = useRef(null);

	const usersFieldRef = useRef(null);
	const hashtagsFieldRef = useRef(null);
	const filesFieldRef = useRef(null);
	// The markup the editor was last seeded with, and how it looked once chips
	// and hashtags were normalised. Together they let a late-arriving
	// `defaultValue` be applied without ever overwriting the writer's own edits.
	const seededHtmlRef = useRef(null);
	const normalizedHtmlRef = useRef(null);

	// `||`, not `??`: the `defaultValue = ''` default turns an omitted prop into an
	// empty string, which `??` would happily accept and leave the contenteditable
	// with no block element for the caret to sit in.
	const startingHtml = defaultValue || "<p><br></p>";

	// Every URL a known file can appear under, pointing back at its id.
	const fileIdByUrl = useMemo(() => {
		const map = new Map();
		const list = Array.isArray(defaultFiles) ? defaultFiles : [];
		for (const item of list) {
			if (!item || typeof item !== "object") continue;
			const fileId = fileIdOf(item);
			if (!fileId) continue;
			const loc = item.location || {};
			const urls = [
				item.url,
				item.src,
				loc.secure_location,
				loc.insecure_location,
				loc.aws_location,
			];
			for (const url of urls) {
				if (typeof url === "string" && url) {
					map.set(normalizeFileUrl(url), fileId);
				}
			}
		}
		return map;
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [JSON.stringify(defaultFiles || [])]);

	const [status, setStatus] = useState("Ready");

	// Plain-text length of the current content. The rich editor gets its real
	// value from syncContent on mount; the plain textarea can measure its own
	// starting value straight away.
	const [charCount, setCharCount] = useState(() =>
		advancedTextEditor ? 0 : (defaultValue || "").length,
	);
	const hasCharacterLimit =
		charactersLimit > 0 && charactersLimit < NO_CHARACTER_LIMIT;
	const overCharacterLimit = hasCharacterLimit && charCount > charactersLimit;
	const characterCountLabel =
		charCount +
		(hasCharacterLimit ? " / " + charactersLimit : "") +
		(charCount === 1 && !hasCharacterLimit ? " character" : " characters");

	const uploadsRef = useRef(new Map());
	// Blob URLs handed to the content itself (demo uploads keep the local
	// preview as their final src). They outlive their upload entry, so they are
	// tracked separately and only released when the editor goes away.
	const keptBlobsRef = useRef(new Set());

	// Guards the state setters that run from a promise: a fetch, an unfurl or an
	// upload can land long after the writer navigated away.
	const isMountedRef = useRef(true);
	const setStatusSafe = (message) => {
		if (isMountedRef.current) setStatus(message);
	};

	// Animation frames still queued. Tracked so unmounting cannot leave a
	// callback behind that writes to a detached editor or steals the page's
	// selection a frame after this component is gone.
	const pendingFramesRef = useRef(new Set());
	const scheduleFrame = (fn) => {
		const frames = pendingFramesRef.current;
		const id = requestAnimationFrame(() => {
			frames.delete(id);
			fn();
		});
		frames.add(id);
		return id;
	};

	// ---- Tables ---------------------------------------------------------------

	const [tableBar, setTableBar] = useState(null); // { top, left }
	const activeTableRef = useRef(null);

	const [tableModal, setTableModal] = useState(null);

	const [showLink, setShowLink] = useState(false);
	const [linkText, setLinkText] = useState("");
	const [linkUrl, setLinkUrl] = useState("");
	const [linkTarget, setLinkTarget] = useState("_blank");
	const [linkRel, setLinkRel] = useState("noopener noreferrer");
	const [linkClass, setLinkClass] = useState("");
	const [blockClassModal, setBlockClassModal] = useState(null); // { tag, value }
	const blockClassTargetRef = useRef(null);
	const mediaClassTargetRef = useRef(null);
	const selectedMediaRef = useRef(null); // { kind, wrapper, media }
	const [mediaSel, setMediaSel] = useState(null); // { kind, top, left, width, height }
	const [linkTip, setLinkTip] = useState(null); // { href, top, left }
	const editingLinkRef = useRef(null);

	// Formatting commands whose on/off state is reflected on the toolbar buttons.
	const [activeFormats, setActiveFormats] = useState({});

	const [showPreview, setShowPreview] = useState(false);
	const [previewHtml, setPreviewHtml] = useState("");

	const [showFiles, setShowFiles] = useState(false);
	const [fileState, setFileState] = useState({
		items: [],
		page: 1,
		totalPages: 1,
		loading: false,
		error: "",
	});
	const [fileSearch, setFileSearch] = useState("");
	// Multi-select: array of { url, name, kind } picked in the File Manager.
	const [fileSelection, setFileSelection] = useState([]);
	// How multiple images get inserted: "stacked" | "gallery" | "carousel"
	const [imageLayout, setImageLayout] = useState("stacked");

	const [showUsers, setShowUsers] = useState(false);
	const [userState, setUserState] = useState({
		items: [],
		page: 1,
		totalPages: 1,
		loading: false,
		error: "",
	});
	const [userSearch, setUserSearch] = useState("");

	const [blockMenu, setBlockMenu] = useState(null); // { top, left }

	// Block reordering (WordPress-style). The handle and the drop indicator are
	// React nodes rendered next to the contentEditable, never inside it, so
	// moving a block only ever relocates the element that is already there.
	const [blockHandle, setBlockHandle] = useState(null); // { top, first, last }
	const [blockDrop, setBlockDrop] = useState(null); // { top }
	const hoveredBlockRef = useRef(null);
	const blockDragRef = useRef(null);

	// @mention autocomplete: { top, left, query } while the user types "@..."
	const [mention, setMention] = useState(null);
	const [mentionIndex, setMentionIndex] = useState(0);

	// Live code snippet modal (HTML + CSS + JS -> sandboxed iframe)
	const [showSnippet, setShowSnippet] = useState(false);
	const [snippet, setSnippet] = useState({
		html: "",
		css: "",
		js: "",
		head: "",
		cssUrls: "",
		jsUrls: "",
	});

	// Abort in-flight uploads, release their blob URLs, and drop any queued
	// frame on unmount.
	useEffect(() => {
		isMountedRef.current = true;
		const uploads = uploadsRef.current;
		const kept = keptBlobsRef.current;
		const frames = pendingFramesRef.current;
		return () => {
			isMountedRef.current = false;
			uploads.forEach((u) => {
				u.xhr.abort();
				URL.revokeObjectURL(u.blobUrl);
			});
			uploads.clear();
			// Blob previews still painted into the content are only safe to release
			// now that the markup holding them is being torn down with us.
			kept.forEach((url) => URL.revokeObjectURL(url));
			kept.clear();
			frames.forEach((id) => cancelAnimationFrame(id));
			frames.clear();
		};
	}, []);

	// ---- Seeding --------------------------------------------------------------

	// Loads the saved draft into the editor and syncs the hidden fields from it.
	// Keyed on the markup rather than running once, because `defaultValue` often
	// lands a render late on an edit page whose record is still being fetched.
	// Declared above the observer effect so the first sync already sees content.
	useIsomorphicLayoutEffect(() => {
		const editor = editorRef.current;
		if (!editor) return;
		if (seededHtmlRef.current === startingHtml) return;

		const current = editor.innerHTML;
		const untouched =
			seededHtmlRef.current === null ||
			!current.trim() ||
			current === "<p><br></p>" ||
			current === normalizedHtmlRef.current;
		// A prop that arrives late must never overwrite work in progress.
		if (!untouched) return;

		if (current !== startingHtml) editor.innerHTML = startingHtml;
		seededHtmlRef.current = startingHtml;
		rehydrateStrippedIds();
		upgradeUserChips();
		highlightHashtags();
		// Chip upgrades and hashtag wrapping rewrite the markup, so what counts as
		// "still untouched" is the normalised result, not the raw prop.
		normalizedHtmlRef.current = editor.innerHTML;
		syncContent();
	}, [startingHtml]);

	// ---- Selection handling ---------------------------------------------------

	useEffect(() => {
		const editor = editorRef.current;
		if (!editor) return;

		try {
			document.execCommand("defaultParagraphSeparator", false, "p");
		} catch (_) {
			/* not supported everywhere; harmless */
		}

		// Bootstrap's JS enables the inserted carousels (prev/next, indicators)
		// right inside the editor. Loaded dynamically because it's browser-only.
		import("bootstrap/dist/js/bootstrap.bundle.min.js").catch(() => {});

		const insideUploadPlaceholder = (node) => {
			let el = node.nodeType === 1 ? node : node.parentElement;
			while (el) {
				if (el.hasAttribute && el.hasAttribute("data-upload-id")) return true;
				el = el.parentElement;
			}
			return false;
		};

		const isFaIconNode = (n) =>
			n.nodeType === 1 &&
			((n.classList && n.classList.contains("svg-inline--fa")) ||
				(n.tagName === "I" && /(^|\s)fa-/.test(n.className || "")));
		const isIgnorableRecord = (r) => {
			if (insideUploadPlaceholder(r.target)) return true;
			if (r.type === "attributes")
				return (
					(r.attributeName || "").indexOf("data-fa-") === 0 ||
					// The flag that styles the block being dragged is transient UI.
					r.attributeName === "data-block-dragging" ||
					isFaIconNode(r.target)
				);
			if (r.type === "childList") {
				const nodes = [...r.addedNodes, ...r.removedNodes];
				return nodes.length > 0 && nodes.every(isFaIconNode);
			}
			return false;
		};
		const observer = new MutationObserver((records) => {
			if (records.every(isIgnorableRecord)) return;
			syncContent();
		});
		observer.observe(editor, {
			subtree: true,
			childList: true,
			characterData: true,
			attributes: true,
		});

		function onSelectionChange() {
			if (document.activeElement === editor) {
				saveSelection();
				updateActiveFormats();
				detectTable();
			}
		}
		document.addEventListener("selectionchange", onSelectionChange);

		// `new FormData(form)` reads the DOM, so the hidden fields are refreshed
		// one last time in the capture phase — before React's own onSubmit handler
		// runs — and what gets posted always matches what is on screen.
		const form = editor.closest("form");
		const onFormSubmit = () => syncContent();
		// A native reset restores the hidden fields but leaves the contenteditable
		// alone, so the editor is put back to the saved draft by hand.
		const onFormReset = () => {
			scheduleFrame(() => {
				if (!editorRef.current) return;
				// The blocks the handle and the saved caret pointed at are about to be
				// thrown away, so neither may outlive the markup it referenced.
				hoveredBlockRef.current = null;
				setBlockHandle(null);
				savedRangeRef.current = null;
				editor.innerHTML = seededHtmlRef.current || startingHtml;
				rehydrateStrippedIds();
				upgradeUserChips();
				highlightHashtags();
				normalizedHtmlRef.current = editor.innerHTML;
				syncContent();
			});
		};
		if (form) {
			form.addEventListener("submit", onFormSubmit, true);
			form.addEventListener("reset", onFormReset);
		}

		return () => {
			observer.disconnect();
			document.removeEventListener("selectionchange", onSelectionChange);
			if (form) {
				form.removeEventListener("submit", onFormSubmit, true);
				form.removeEventListener("reset", onFormReset);
			}
		};
	}, []);

	const syncContent = () => {
		const editor = editorRef.current;
		if (!editor) return;

		const hasContent =
			editor.textContent.trim() !== "" ||
			!!editor.querySelector("img, video, audio, iframe");

		// Placeholders for in-flight uploads are transient UI, so they are stripped
		// from the submitted markup and from the character count alike.
		let source = editor;
		if (
			hasContent &&
			editor.querySelector(
				"[data-upload-id], [data-block-dragging], .carousel-caption, .figure-caption",
			)
		) {
			source = editor.cloneNode(true);
			source
				.querySelectorAll("[data-upload-id]")
				.forEach((node) => node.remove());
			// The drag flag is editor-only chrome and must never reach the database.
			source
				.querySelectorAll("[data-block-dragging]")
				.forEach((node) => node.removeAttribute("data-block-dragging"));
			// Captions are held inert by editor-only attributes; readers get plain
			// markup, so the lock is cleaned off every kind of caption on save.
			source
				.querySelectorAll(
					".carousel-caption, .carousel-caption [contenteditable], .figure-caption",
				)
				.forEach((node) => {
					node.removeAttribute("contenteditable");
					node.removeAttribute("data-placeholder");
				});
		}
		const html = hasContent ? source.innerHTML : "";
		const { users, hashtags, files } = extractEntities(editor);

		setCharCount(hasContent ? countCharacters(source) : 0);

		writeField(hiddenFieldRef, html);
		writeField(usersFieldRef, JSON.stringify(users));
		writeField(hashtagsFieldRef, JSON.stringify(hashtags));
		writeField(filesFieldRef, JSON.stringify(files));
	};

	// Every embedded file carries its id on the element itself, so the ids can be
	// read straight back out of the markup — the same trick `.user-chip` uses.
	const extractFiles = (editor) => {
		const files = [];
		const seenFiles = new Set();
		editor.querySelectorAll("[data-file-id]").forEach((node) => {
			// A placeholder for an upload still in flight is not embedded content.
			if (node.closest("[data-upload-id]")) return;
			const id = (node.getAttribute("data-file-id") || "").trim();
			if (!id || seenFiles.has(id)) return;
			seenFiles.add(id);
			files.push(id);
		});
		return files;
	};

	const extractEntities = (editor) => {
		const users = [];
		const seenUsers = new Set();
		editor.querySelectorAll(".user-chip").forEach((chip) => {
			const id = chip.getAttribute("data-user-id") || "";
			const username = (
				chip.getAttribute("data-username") ||
				chip.textContent ||
				""
			)
				.trim()
				.replace(/^@/, "");
			const key = id || username;
			if (!key || seenUsers.has(key)) return;
			seenUsers.add(key);
			users.push({ id, username });
		});

		const files = extractFiles(editor);

		const hashtags = [];
		const seenTags = new Set();
		const addTag = (tag) => {
			const key = tag.toLowerCase();
			if (!key || seenTags.has(key)) return;
			seenTags.add(key);
			hashtags.push(tag);
		};

		editor.querySelectorAll("span.hashtag").forEach((sp) => {
			addTag(
				sp.getAttribute("data-hashtag") || sp.textContent.replace(/^#/, ""),
			);
		});

		// Read the text once: `textContent` rebuilds the whole string on every
		// access, so scanning against the getter re-flattened the document for
		// each hashtag found.
		const text = editor.textContent || "";
		const re = /(^|[^\p{L}\p{N}_#])#([\p{L}\p{N}_]+)/gu;
		let m;
		while ((m = re.exec(text))) addTag(m[2]);

		return { users, hashtags, files };
	};

	// ---- Hashtag highlighting -----------------------------------------------

	const HASHTAG_RE = /^#[\p{L}\p{N}_]+$/u;

	const highlightHashtags = () => {
		const editor = editorRef.current;
		if (!editor) return;
		const sel = window.getSelection();
		const caretNode = sel && sel.rangeCount > 0 ? sel.anchorNode : null;
		const caretOffset = sel && sel.rangeCount > 0 ? sel.anchorOffset : 0;

		// 1. Unwrap spans that no longer hold a valid hashtag.
		editor.querySelectorAll("span.hashtag").forEach((sp) => {
			if (HASHTAG_RE.test(sp.textContent)) {
				sp.setAttribute("data-hashtag", sp.textContent.slice(1));
				return;
			}
			const parent = sp.parentNode;
			let restoreOffset = -1;
			if (caretNode && sp.contains(caretNode)) restoreOffset = caretOffset;
			const first = sp.firstChild;
			while (sp.firstChild) parent.insertBefore(sp.firstChild, sp);
			parent.removeChild(sp);
			if (restoreOffset >= 0 && first && sel) {
				const r = document.createRange();
				r.setStart(
					first,
					Math.min(restoreOffset, first.nodeValue ? first.nodeValue.length : 0),
				);
				r.collapse(true);
				sel.removeAllRanges();
				sel.addRange(r);
			}
		});

		// 2. Wrap hashtags found in plain text nodes.
		const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT, {
			acceptNode(node) {
				let el = node.parentNode;
				while (el && el !== editor) {
					const tag = el.tagName;
					if (tag === "CODE" || tag === "PRE" || tag === "A")
						return NodeFilter.FILTER_REJECT;
					if (
						el.classList &&
						(el.classList.contains("hashtag") ||
							el.classList.contains("user-chip"))
					)
						return NodeFilter.FILTER_REJECT;
					el = el.parentNode;
				}
				return NodeFilter.FILTER_ACCEPT;
			},
		});
		const textNodes = [];
		while (walker.nextNode()) textNodes.push(walker.currentNode);

		const scanRe = /#[\p{L}\p{N}_]+/gu;
		for (const node of textNodes) {
			const text = node.nodeValue;
			if (!text || text.indexOf("#") === -1) continue;
			scanRe.lastIndex = 0;
			const matches = [];
			let m;
			while ((m = scanRe.exec(text))) {
				const before = m.index === 0 ? "" : text[m.index - 1];
				// # must start a token, not sit inside a word or another hashtag.
				if (before && /[\p{L}\p{N}_#]/u.test(before)) continue;
				const end = m.index + m[0].length;
				// Never wrap the token the caret is inside (still being typed).
				if (node === caretNode && caretOffset >= m.index && caretOffset <= end)
					continue;
				matches.push({ start: m.index, end });
			}
			if (!matches.length) continue;

			const inThisNode = node === caretNode;
			const frag = document.createDocumentFragment();
			let caretTarget = null;
			let caretTargetOffset = 0;
			let last = 0;
			const addText = (from, to) => {
				if (to <= from) return;
				const t = document.createTextNode(text.slice(from, to));
				frag.appendChild(t);
				if (inThisNode && caretOffset >= from && caretOffset <= to) {
					caretTarget = t;
					caretTargetOffset = caretOffset - from;
				}
			};
			for (const { start, end } of matches) {
				addText(last, start);
				const span = document.createElement("span");
				span.className = "hashtag";
				span.setAttribute("data-hashtag", text.slice(start + 1, end));
				span.textContent = text.slice(start, end);
				frag.appendChild(span);
				last = end;
			}
			addText(last, text.length);
			node.parentNode.replaceChild(frag, node);
			if (caretTarget && sel) {
				const r = document.createRange();
				r.setStart(
					caretTarget,
					Math.min(caretTargetOffset, caretTarget.nodeValue.length),
				);
				r.collapse(true);
				sel.removeAllRanges();
				sel.addRange(r);
			}
		}
	};

	const TRACKED_COMMANDS = [
		"bold",
		"italic",
		"underline",
		"strikeThrough",
		"insertUnorderedList",
		"insertOrderedList",
		"justifyLeft",
		"justifyCenter",
		"justifyRight",
	];

	const updateActiveFormats = () => {
		const next = {};
		for (const cmd of TRACKED_COMMANDS) {
			try {
				next[cmd] = document.queryCommandState(cmd);
			} catch (_) {
				next[cmd] = false;
			}
		}
		// Inline code has no execCommand, so its state comes from the DOM.
		next.inlineCode = !!findInlineCodeAncestor();
		// Same for links: queryCommandState has no "link" state.
		next.link = !!findLinkAncestor();
		setActiveFormats((prev) => {
			// Avoid a re-render when nothing changed (selectionchange fires often).
			for (const key of Object.keys(next)) {
				if (prev[key] !== next[key]) return next;
			}
			return prev;
		});
	};

	const findLinkAncestor = () => {
		const editor = editorRef.current;
		const sel = window.getSelection();
		if (!editor || !sel || sel.rangeCount === 0) return null;
		let node = sel.anchorNode;
		if (!node || !editor.contains(node)) return null;
		if (node.nodeType === 3) node = node.parentNode;
		const a = node && node.closest ? node.closest("a[href]") : null;
		return a && editor.contains(a) ? a : null;
	};

	// Mention chips and link-preview cards are inert, so only a plain inline
	// link can be rewritten through the link dialog.
	const isEditableLink = (a) => !!a && !a.closest('[contenteditable="false"]');

	const findInlineCodeAncestor = () => {
		const editor = editorRef.current;
		const sel = window.getSelection();
		if (!editor || !sel || sel.rangeCount === 0) return null;
		let node = sel.anchorNode;
		if (!node || !editor.contains(node)) return null;
		if (node.nodeType === 3) node = node.parentNode;
		let codeEl = null;
		while (node && node !== editor) {
			if (node.tagName === "PRE") return null;
			if (node.tagName === "CODE" && !codeEl) codeEl = node;
			node = node.parentNode;
		}
		return codeEl;
	};

	const saveSelection = () => {
		const editor = editorRef.current;
		const sel = window.getSelection();
		if (
			sel &&
			sel.rangeCount > 0 &&
			editor &&
			editor.contains(sel.anchorNode)
		) {
			savedRangeRef.current = sel.getRangeAt(0);
		}
	};

	const restoreSelection = () => {
		const editor = editorRef.current;
		if (!editor) return;
		editor.focus();
		const range = savedRangeRef.current;
		if (!range) return;
		// A saved Range keeps its nodes alive even after the markup around them
		// was replaced (a form reset, a cleared editor, a re-seed). Re-applying a
		// range that no longer points into the editor drops the caret outside the
		// content, so a stale one is discarded instead.
		if (!editor.contains(range.commonAncestorContainer)) {
			savedRangeRef.current = null;
			return;
		}
		const sel = window.getSelection();
		if (!sel) return;
		sel.removeAllRanges();
		sel.addRange(range);
	};

	const insertNodeAtCursor = (node) => {
		const editor = editorRef.current;
		if (!editor) return;
		restoreSelection();
		const sel = window.getSelection();
		// Without a caret of our own, appending is the only safe landing spot —
		// inserting into a range that points somewhere else on the page would put
		// the node outside the editor entirely.
		if (
			!sel ||
			sel.rangeCount === 0 ||
			!editor.contains(sel.getRangeAt(0).commonAncestorContainer)
		) {
			editor.appendChild(node);
			return;
		}
		const range = sel.getRangeAt(0);
		range.deleteContents();
		range.insertNode(node);
		range.setStartAfter(node);
		range.collapse(true);
		sel.removeAllRanges();
		sel.addRange(range);
		saveSelection();
	};

	const insertBlockAtCursor = (node) => {
		const editor = editorRef.current;
		if (!editor) return;
		restoreSelection();
		const sel = window.getSelection();

		const isEmptyBlock = (el) =>
			el.nodeType === 1 &&
			el.textContent.trim() === "" &&
			!el.querySelector("img, video, audio, iframe");

		const finish = () => {
			// Guarantee an editable paragraph right after the block for the caret.
			let after = node.nextSibling;
			const afterIsUsable =
				after &&
				((after.nodeType === 3 && after.nodeValue.trim() !== "") ||
					(after.nodeType === 1 &&
						after.getAttribute("contenteditable") !== "false"));
			if (!afterIsUsable) {
				const p = document.createElement("p");
				p.appendChild(document.createElement("br"));
				node.parentNode.insertBefore(p, node.nextSibling);
				after = p;
			}
			if (sel) {
				const r = document.createRange();
				r.setStart(after, 0);
				r.collapse(true);
				sel.removeAllRanges();
				sel.addRange(r);
			}
			saveSelection();
		};

		let anchor = sel && sel.rangeCount > 0 ? sel.anchorNode : null;
		if (!anchor || !editor.contains(anchor)) {
			editor.appendChild(node);
			finish();
			return;
		}

		// Caret directly on the editor element: insert at that child index.
		if (anchor === editor) {
			editor.insertBefore(node, editor.childNodes[sel.anchorOffset] || null);
			finish();
			return;
		}

		// Find the top-level child of the editor that contains the caret.
		let block = anchor;
		while (block.parentNode !== editor) block = block.parentNode;

		// Bare text node sitting directly under the editor: split it in two.
		if (block.nodeType === 3) {
			const off = anchor === block ? sel.anchorOffset : 0;
			const tailText = block.splitText(off);
			editor.insertBefore(node, tailText);
			finish();
			return;
		}

		// Atomic block (carousel, embed card...): insert right after it.
		if (
			block.nodeType === 1 &&
			block.getAttribute("contenteditable") === "false"
		) {
			editor.insertBefore(node, block.nextSibling);
			finish();
			return;
		}

		const range = sel.getRangeAt(0);
		range.deleteContents();

		// Empty paragraph: place the block before it and reuse it for the caret.
		if (isEmptyBlock(block)) {
			editor.insertBefore(node, block);
			finish();
			return;
		}

		// Split the block at the caret: content after the caret moves into a
		// clone that lands below the inserted node.
		const afterRange = document.createRange();
		afterRange.selectNodeContents(block);
		afterRange.setStart(range.endContainer, range.endOffset);
		const tailFrag = afterRange.extractContents();
		const tail = block.cloneNode(false);
		tail.appendChild(tailFrag);

		editor.insertBefore(node, block.nextSibling);
		if (!isEmptyBlock(tail)) {
			editor.insertBefore(tail, node.nextSibling);
		}
		if (isEmptyBlock(block)) {
			block.remove();
		}
		finish();
	};

	// ---- External URL embedding (paste-to-embed) --------------------------------

	// A paste is treated as "embed this URL" only when the clipboard contains
	// nothing but a single http(s) URL.
	const extractLoneUrl = (text) => {
		const t = (text || "").trim();
		if (!t || /\s/.test(t)) return null;
		if (!/^https?:\/\/[^\s]+$/i.test(t)) return null;
		try {
			new URL(t);
			return t;
		} catch (_) {
			return null;
		}
	};

	const handlePaste = (e) => {
		const text = e.clipboardData && e.clipboardData.getData("text/plain");
		const url = extractLoneUrl(text);
		if (!url) return; // normal paste: let the browser handle it

		e.preventDefault();

		// Insert a placeholder immediately so the user sees feedback while the
		// server unfurls the URL.
		const placeholder = document.createElement("div");
		placeholder.className =
			"card my-2 p-3 d-flex flex-row align-items-center gap-2 text-body-secondary";
		placeholder.setAttribute("contenteditable", "false");
		placeholder.innerHTML =
			'<span class="spinner-border spinner-border-sm" aria-hidden="true"></span><span class="small">Embedding ' +
			escapeHtml(url) +
			"…</span>";

		insertBlockAtCursor(placeholder);
		setStatus("Unfurling link…");

		const linkParagraph = (u) => {
			const p = document.createElement("p");
			p.appendChild(buildPlainLink(u));
			return p;
		};

		unfurlUrl(url)
			.then((data) => {
				if (!data || !data.ok)
					throw new Error((data && data.error) || "Unfurl failed");
				let node;
				if (data.type === "embed") {
					node = buildWordPressEmbed(data);
				} else if (data.type === "card") {
					node = buildOgCard(data);
				} else {
					node = linkParagraph(data.url);
				}
				// The writer may have deleted the placeholder — or left the page —
				// while the server was fetching. `replaceWith` on a detached node
				// silently drops the embed, so the result is discarded explicitly.
				if (!placeholder.isConnected) return;
				placeholder.replaceWith(node);
				setStatusSafe(
					data.type === "embed"
						? "WordPress post embedded"
						: data.type === "card"
							? "Link preview added"
							: "Link added",
				);
			})
			.catch(() => {
				if (!placeholder.isConnected) return;
				placeholder.replaceWith(linkParagraph(url));
				setStatusSafe("Link added");
			});
	};

	// WordPress serves every post at <post-url>/embed/ with its own custom CSS.
	const buildWordPressEmbed = (data) => {
		const fig = document.createElement("figure");
		fig.className = "my-3";
		fig.setAttribute("contenteditable", "false");
		const iframe = document.createElement("iframe");
		iframe.src = data.embedSrc;
		iframe.title = data.title || "Embedded WordPress post";
		iframe.className = "w-100 border rounded";
		iframe.style.height = "360px";
		iframe.setAttribute("loading", "lazy");
		iframe.setAttribute(
			"sandbox",
			"allow-scripts allow-same-origin allow-popups",
		);
		iframe.setAttribute("referrerpolicy", "no-referrer-when-downgrade");
		fig.appendChild(iframe);
		return fig;
	};

	// OpenGraph object: a clickable Bootstrap card with image, title,
	// description and site name.
	const buildOgCard = (data) => {
		const a = document.createElement("a");
		a.href = data.url;
		a.target = "_blank";
		a.rel = "noopener noreferrer";
		a.className =
			"card og-card my-3 text-decoration-none text-body d-block overflow-hidden";
		a.setAttribute("contenteditable", "false");

		const media = data.image
			? '<div class="col-4 col-md-3"><img src="' +
				escapeHtml(data.image) +
				'" alt="" class="w-100 h-100 object-fit-cover" /></div>'
			: "";
		const favicon = data.favicon
			? '<img src="' +
				escapeHtml(data.favicon) +
				'" alt="" width="16" height="16" class="me-1 align-text-bottom" />'
			: "";

		a.innerHTML =
			'<div class="row g-0 flex-row-reverse">' +
			media +
			'<div class="col"><div class="card-body py-2 px-3">' +
			'<p class="fw-semibold mb-1 text-truncate-2">' +
			escapeHtml(data.title || data.url) +
			"</p>" +
			(data.description
				? '<p class="small text-body-secondary mb-1 text-truncate-2">' +
					escapeHtml(data.description) +
					"</p>"
				: "") +
			'<p class="small text-body-secondary mb-0">' +
			favicon +
			escapeHtml(data.siteName || "") +
			"</p>" +
			"</div></div></div>";
		return a;
	};

	const buildPlainLink = (url) => {
		const a = document.createElement("a");
		a.href = url;
		a.target = "_blank";
		a.rel = "noopener noreferrer";
		a.textContent = url;
		return a;
	};

	// ---- Toolbar commands -----------------------------------------------------

	const exec = (cmd, value = null) => {
		restoreSelection();
		document.execCommand(cmd, false, value);
		saveSelection();
		updateActiveFormats();
		editorRef.current && editorRef.current.focus();
	};

	// Bootstrap button class helper: adds .active while the format is on.
	const tbtn = (cmd, base = "btn btn-outline-secondary btn-sm") => {
		return activeFormats[cmd] ? base + " active" : base;
	};

	const inList =
		!!activeFormats.insertUnorderedList || !!activeFormats.insertOrderedList;

	// ---- Inline code -----------------------------------------------------------

	const toggleInlineCode = () => {
		restoreSelection();
		const editor = editorRef.current;
		const sel = window.getSelection();
		if (!editor || !sel || sel.rangeCount === 0) return;

		const codeEl = findInlineCodeAncestor();
		if (codeEl) {
			// Deactivate: unwrap the <code> element but keep its contents.
			const parent = codeEl.parentNode;
			const range = document.createRange();
			let first = null;
			let last = null;
			while (codeEl.firstChild) {
				const child = codeEl.firstChild;
				parent.insertBefore(child, codeEl);
				if (!first) first = child;
				last = child;
			}
			parent.removeChild(codeEl);
			if (first && last) {
				range.setStartBefore(first);
				range.setEndAfter(last);
				sel.removeAllRanges();
				sel.addRange(range);
			}
		} else {
			const range = sel.getRangeAt(0);
			const code = document.createElement("code");
			if (range.collapsed) {
				// No selection: create an empty inline code and put the caret inside.
				code.appendChild(document.createTextNode("\u200B"));
				range.insertNode(code);
				const inner = document.createRange();
				inner.selectNodeContents(code);
				inner.collapse(false);
				sel.removeAllRanges();
				sel.addRange(inner);
			} else {
				// Wrap the selected text in <code>. extractContents keeps the
				// selection's inline formatting (bold, links, etc.) intact.
				code.appendChild(range.extractContents());
				range.insertNode(code);
				const wrap = document.createRange();
				wrap.selectNodeContents(code);
				sel.removeAllRanges();
				sel.addRange(wrap);
			}
		}
		saveSelection();
		updateActiveFormats();
		editor.focus();
		setStatus(codeEl ? "Inline code removed" : "Inline code applied");
	};

	// ---- Enter-twice: fresh paragraph + block menu -----------------------------

	const currentBlock = () => {
		const editor = editorRef.current;
		const sel = window.getSelection();
		if (!editor || !sel || sel.rangeCount === 0) return null;
		let node = sel.anchorNode;
		if (!node || !editor.contains(node)) return null;
		// When the caret sits directly on the editor element, resolve to the
		// child block at the caret offset.
		if (node === editor) {
			const idx = Math.min(sel.anchorOffset, editor.childNodes.length - 1);
			node = editor.childNodes[idx] || null;
			if (!node) return null;
		}
		if (node.nodeType === 3) node = node.parentNode;
		while (node && node !== editor) {
			if (BLOCK_TAGS.indexOf(node.tagName) !== -1) return node;
			node = node.parentNode;
		}
		return null;
	};

	// ---- Block classes ---------------------------------------------------------

	// Resolves any node to the media structure it belongs to, always at the
	// outermost level: a gallery tile or its ratio box resolves to the gallery,
	// a slide to the carousel, an <img> to its <figure>. Inner parts are never
	// returned, so their structural classes can't be overwritten.
	const mediaTargetFrom = (start) => {
		const editor = editorRef.current;
		let node = start;
		if (!editor || !node || node === editor || !editor.contains(node))
			return null;
		if (node.nodeType === 3) node = node.parentNode;
		let loose = null;
		while (node && node !== editor) {
			if (node.nodeType === 1) {
				if (node.tagName === "DIV" && node.classList.contains("carousel"))
					return { kind: "carousel", wrapper: node, media: null };
				if (isGalleryRow(node))
					return { kind: "gallery", wrapper: node, media: null };
				if (node.tagName === "FIGURE" && !isGalleryRow(node.parentElement)) {
					const media = singleMediaOf(node);
					if (media) return { kind: mediaKindOf(media), wrapper: node, media };
				}
				// Older posts may hold a bare <img>/<video> with no <figure> around it.
				if (!loose && MEDIA_TAGS.indexOf(node.tagName) !== -1) loose = node;
			}
			node = node.parentNode;
		}
		return loose
			? { kind: mediaKindOf(loose), wrapper: null, media: loose }
			: null;
	};

	// With the caret parked on the editor itself (beside an atomic block such
	// as a carousel), the blocks on both sides of the offset are checked.
	const mediaTargetFromCaret = () => {
		const editor = editorRef.current;
		const sel = window.getSelection();
		if (!editor || !sel || sel.rangeCount === 0) return null;
		const node = sel.anchorNode;
		if (node === editor) {
			return (
				mediaTargetFrom(editor.childNodes[sel.anchorOffset]) ||
				mediaTargetFrom(editor.childNodes[sel.anchorOffset - 1])
			);
		}
		return mediaTargetFrom(node);
	};

	const mediaElementOf = (target) =>
		target ? target.wrapper || target.media : null;

	// The outline is drawn beside the contentEditable, never on the media
	// itself, so selecting something never adds markup to the saved HTML.
	const positionMediaOutline = () => {
		const target = selectedMediaRef.current;
		const el = mediaElementOf(target);
		const wrapper = wrapperRef.current;
		if (!el || !el.isConnected || !wrapper) {
			selectedMediaRef.current = null;
			setMediaSel((prev) => (prev ? null : prev));
			return;
		}
		const rect = el.getBoundingClientRect();
		const wrapRect = wrapper.getBoundingClientRect();
		const next = {
			kind: target.kind,
			top: rect.top - wrapRect.top,
			left: rect.left - wrapRect.left,
			width: rect.width,
			height: rect.height,
		};
		setMediaSel((prev) =>
			prev &&
			prev.kind === next.kind &&
			Math.abs(prev.top - next.top) < 0.5 &&
			Math.abs(prev.left - next.left) < 0.5 &&
			Math.abs(prev.width - next.width) < 0.5 &&
			Math.abs(prev.height - next.height) < 0.5
				? prev
				: next,
		);
	};

	const selectMedia = (target) => {
		selectedMediaRef.current = target;
		positionMediaOutline();
	};

	const clearMediaSelection = () => {
		if (!selectedMediaRef.current) return;
		selectedMediaRef.current = null;
		setMediaSel(null);
	};

	const openBlockClassModal = () => {
		saveSelection();
		const selected = selectedMediaRef.current;
		const media =
			(selected && mediaElementOf(selected).isConnected ? selected : null) ||
			mediaTargetFromCaret();
		if (media) {
			const keep = !media.wrapper
				? []
				: media.kind === "gallery"
					? PROTECTED_CLASSES.gallery
					: media.kind === "carousel"
						? PROTECTED_CLASSES.carousel
						: PROTECTED_CLASSES.figure;
			blockClassTargetRef.current = media.wrapper;
			mediaClassTargetRef.current = media.media;
			setBlockClassModal({
				kind: media.kind,
				tag: media.wrapper ? media.wrapper.tagName.toLowerCase() : null,
				keep,
				value: media.wrapper ? classesWithout(media.wrapper, keep) : "",
				mediaTag: media.media ? media.media.tagName.toLowerCase() : null,
				mediaValue: media.media ? media.media.getAttribute("class") || "" : "",
			});
			return;
		}
		const block = currentBlock();
		if (!block) {
			setStatus("Place the cursor inside a paragraph or select an image first");
			return;
		}
		blockClassTargetRef.current = block;
		mediaClassTargetRef.current = null;
		setBlockClassModal({
			kind: "block",
			tag: block.tagName.toLowerCase(),
			keep: [],
			value: block.getAttribute("class") || "",
			mediaTag: null,
			mediaValue: "",
		});
	};

	const closeBlockClassModal = () => {
		blockClassTargetRef.current = null;
		mediaClassTargetRef.current = null;
		setBlockClassModal(null);
	};

	const applyBlockClass = () => {
		const modal = blockClassModal;
		const wrapper = blockClassTargetRef.current;
		const media = mediaClassTargetRef.current;
		let changed = false;
		if (modal && modal.tag && wrapper && wrapper.isConnected) {
			setOrRemoveAttr(
				wrapper,
				"class",
				normalizeTokens(modal.keep.join(" ") + " " + modal.value),
			);
			changed = true;
		}
		if (modal && modal.mediaTag && media && media.isConnected) {
			setOrRemoveAttr(media, "class", normalizeTokens(modal.mediaValue));
			changed = true;
		}
		if (changed) setStatus("Classes updated");
		closeBlockClassModal();
		restoreSelection();
		editorRef.current && editorRef.current.focus();
		// New classes can resize the media, so the outline follows on next paint.
		requestAnimationFrame(positionMediaOutline);
	};

	const topLevelBlockOf = (node) => {
		const editor = editorRef.current;
		let top = node;
		while (top.parentNode && top.parentNode !== editor) top = top.parentNode;
		return top;
	};

	const isEmptyBlock = (el) => {
		if (!el) return false;
		const text = (el.textContent || "").replace(/\u00A0/g, " ").trim();
		if (text) return false;
		// Blocks containing media or chips are not empty
		return !el.querySelector("img,video,audio,iframe,.user-chip,figure");
	};

	const placeCaretIn = (el) => {
		const sel = window.getSelection();
		const range = document.createRange();
		range.selectNodeContents(el);
		range.collapse(true);
		sel.removeAllRanges();
		sel.addRange(range);
		saveSelection();
	};

	const showBlockMenuAt = (el) => {
		const wrapper = wrapperRef.current;
		if (!wrapper) return;
		const rect = el.getBoundingClientRect();
		const wrapRect = wrapper.getBoundingClientRect();
		setBlockMenu({
			top: rect.bottom - wrapRect.top + 4,
			left: Math.min(rect.left - wrapRect.left, wrapper.clientWidth - 240),
		});
	};

	// ---- Block reordering (drag the handle, or the arrow keys) ----------------

	// Every direct child of the editor is a "block": a paragraph, a heading, a
	// figure, a table wrapper, a carousel... Reordering is a single
	// `insertBefore` of that very element, so no wrapper is ever introduced and
	// the markup that gets saved keeps exactly the nodes the writer inserted.

	const topLevelBlockFrom = (node) => {
		const editor = editorRef.current;
		if (!editor || !node) return null;
		let el = node.nodeType === 1 ? node : node.parentElement;
		if (!el || el === editor || !editor.contains(el)) return null;
		while (el.parentElement && el.parentElement !== editor)
			el = el.parentElement;
		return el.parentElement === editor ? el : null;
	};

	const positionBlockHandle = (el) => {
		const editor = editorRef.current;
		const wrapper = wrapperRef.current;
		if (!editor || !wrapper || !el || !editor.contains(el)) {
			hoveredBlockRef.current = null;
			setBlockHandle(null);
			return;
		}
		const rect = el.getBoundingClientRect();
		const wrapRect = wrapper.getBoundingClientRect();
		hoveredBlockRef.current = el;
		// Sit at the block's vertical midpoint; the handle itself is translated
		// up by half its own height in CSS so it stays centred whatever its size.
		setBlockHandle({
			top: rect.top - wrapRect.top + rect.height / 2,
			first: !el.previousElementSibling,
			last: !el.nextElementSibling,
		});
	};

	const hideBlockHandle = () => {
		if (blockDragRef.current) return;
		hoveredBlockRef.current = null;
		setBlockHandle(null);
	};

	// Keyboard users never hover: the handle follows the block the caret is in.
	const trackBlockHandleFromCaret = () => {
		if (blockDragRef.current) return;
		const sel = window.getSelection();
		const el = topLevelBlockFrom(
			sel && sel.rangeCount > 0 ? sel.anchorNode : null,
		);
		if (!el || el === hoveredBlockRef.current) return;
		positionBlockHandle(el);
	};

	const onEditorMouseMove = (e) => {
		// While dragging, the handle owns the pointer; the hover target is frozen.
		if (blockDragRef.current) return;
		updateLinkTip(e.target);
		// Media can move under the outline (images loading, blocks reordered).
		if (selectedMediaRef.current) positionMediaOutline();
		const el = topLevelBlockFrom(e.target);
		if (!el || el === hoveredBlockRef.current) return;
		positionBlockHandle(el);
	};

	// Keyboard equivalent of the drag: one step up or down per press.
	const moveHoveredBlock = (direction) => {
		const editor = editorRef.current;
		const el = hoveredBlockRef.current;
		if (!editor || !el || !editor.contains(el)) return;
		if (direction < 0) {
			const prev = el.previousElementSibling;
			if (!prev) return;
			editor.insertBefore(el, prev);
		} else {
			const next = el.nextElementSibling;
			if (!next) return;
			editor.insertBefore(el, next.nextSibling);
		}
		syncContent();
		positionBlockHandle(el);
		el.scrollIntoView({ block: "nearest" });
		setStatus(direction < 0 ? "Block moved up" : "Block moved down");
	};

	// Where the block would land if it were dropped at `clientY`: the sibling to
	// insert it before (null = last position) and the indicator's offset.
	const blockDropTargetFor = (clientY) => {
		const editor = editorRef.current;
		const wrapper = wrapperRef.current;
		if (!editor || !wrapper) return { before: null, top: 0 };
		const wrapRect = wrapper.getBoundingClientRect();
		const dragged = blockDragRef.current && blockDragRef.current.el;
		const blocks = Array.from(editor.children).filter((b) => b !== dragged);
		for (const block of blocks) {
			const rect = block.getBoundingClientRect();
			if (clientY < rect.top + rect.height / 2) {
				return { before: block, top: rect.top - wrapRect.top };
			}
		}
		const last = blocks[blocks.length - 1];
		const rect = (last || editor).getBoundingClientRect();
		return {
			before: null,
			top: (last ? rect.bottom : rect.top) - wrapRect.top,
		};
	};

	const startBlockDrag = (e) => {
		const editor = editorRef.current;
		const el = hoveredBlockRef.current;
		// A second pointer going down mid-drag (a touch alongside a mouse) would
		// overwrite `blockDragRef` and strand the first drag's window listeners
		// with no `detach` left to call.
		if (blockDragRef.current) return;
		if (!editor || !el || !editor.contains(el)) return;
		e.preventDefault();
		const handle = e.currentTarget;
		try {
			handle.setPointerCapture(e.pointerId);
		} catch (_) {
			/* capture is best-effort; the window listeners below are the real path */
		}
		el.setAttribute("data-block-dragging", "true");
		document.body.classList.add("editor-block-dragging");
		const target = blockDropTargetFor(e.clientY);

		// The drag is tracked on the window rather than the handle. Pointer
		// capture can be refused, and a release outside the handle — or a lost
		// pointer from an alt-tab or a context menu — would then never deliver
		// pointerup, stranding `blockDragRef` and leaving the whole page
		// unselectable under the grabbing cursor.
		const onPointerMove = (ev) => onBlockDragMove(ev);
		const onPointerUp = (ev) => {
			if (ev.pointerId === e.pointerId) endBlockDrag(true);
		};
		const onPointerCancel = () => endBlockDrag(false);
		const onKeyDown = (ev) => {
			if (ev.key === "Escape") endBlockDrag(false);
		};
		const onWindowBlur = () => endBlockDrag(false);
		window.addEventListener("pointermove", onPointerMove);
		window.addEventListener("pointerup", onPointerUp);
		window.addEventListener("pointercancel", onPointerCancel);
		window.addEventListener("keydown", onKeyDown);
		window.addEventListener("blur", onWindowBlur);

		blockDragRef.current = {
			el,
			handle,
			pointerId: e.pointerId,
			before: target.before,
			detach: () => {
				window.removeEventListener("pointermove", onPointerMove);
				window.removeEventListener("pointerup", onPointerUp);
				window.removeEventListener("pointercancel", onPointerCancel);
				window.removeEventListener("keydown", onKeyDown);
				window.removeEventListener("blur", onWindowBlur);
			},
		};
		setBlockDrop({ top: target.top });
		setStatus("Drag to reorder — release to drop the block in place");
	};

	const onBlockDragMove = (e) => {
		const drag = blockDragRef.current;
		if (!drag) return;
		e.preventDefault();
		const target = blockDropTargetFor(e.clientY);
		drag.before = target.before;
		setBlockDrop((prev) =>
			prev && Math.abs(prev.top - target.top) < 0.5
				? prev
				: { top: target.top },
		);
		// Keep the drop point reachable when the document runs past the viewport.
		if (e.clientY < 72) window.scrollBy(0, -16);
		else if (e.clientY > window.innerHeight - 72) window.scrollBy(0, 16);
	};

	const endBlockDrag = (commit) => {
		const drag = blockDragRef.current;
		if (!drag) return;
		blockDragRef.current = null;
		const { el, handle, pointerId, before, detach } = drag;
		if (detach) detach();
		try {
			handle.releasePointerCapture(pointerId);
		} catch (_) {
			/* already released */
		}
		el.removeAttribute("data-block-dragging");
		document.body.classList.remove("editor-block-dragging");
		setBlockDrop(null);

		const editor = editorRef.current;
		const stillThere = editor && editor.contains(el);
		// `before` is only a valid reference point while it is still a child of
		// the editor; insertBefore throws if it was removed mid-drag.
		const targetValid = !before || (editor && before.parentNode === editor);
		const unchanged = before
			? el.nextElementSibling === before
			: !el.nextElementSibling;
		if (commit && stillThere && targetValid && !unchanged) {
			editor.insertBefore(el, before);
			syncContent();
			setStatus("Block moved");
		} else {
			setStatus(commit ? "Ready" : "Move cancelled");
		}
		positionBlockHandle(stillThere ? el : null);
	};

	// A drag that outlives the component would leave the page unselectable and
	// its window listeners attached.
	useEffect(() => {
		const drag = blockDragRef;
		return () => {
			if (drag.current && drag.current.detach) drag.current.detach();
			drag.current = null;
			document.body.classList.remove("editor-block-dragging");
		};
	}, []);

	const handleKeyDown = (e) => {
		clearMediaSelection();
		// @mention dropdown captures navigation keys while open.
		if (mention) {
			if (e.key === "ArrowDown") {
				e.preventDefault();
				setMentionIndex((i) =>
					Math.min(i + 1, Math.max(mentionMatches.length - 1, 0)),
				);
				return;
			}
			if (e.key === "ArrowUp") {
				e.preventDefault();
				setMentionIndex((i) => Math.max(i - 1, 0));
				return;
			}
			if ((e.key === "Enter" || e.key === "Tab") && mentionMatches.length) {
				if (e.nativeEvent.isComposing || e.keyCode === 229) return;
				e.preventDefault();
				applyMention(mentionMatches[mentionIndex] || mentionMatches[0]);
				return;
			}
			if (e.key === "Escape") {
				e.preventDefault();
				setMention(null);
				return;
			}
		}

		// Tab nests list items, or moves between table cells, instead of leaving
		// the editor. Lists win when the caret is inside one, including a list
		// that happens to live in a table cell.
		if (e.key === "Tab" && handleListTab(e)) return;
		if (e.key === "Tab" && handleTableTab(e)) return;

		// Any key other than Enter dismisses the block menu.
		if (blockMenu && e.key !== "Enter") setBlockMenu(null);

		if (e.key !== "Enter") return;
		// Respect CJK IME composition.
		if (e.nativeEvent.isComposing || e.keyCode === 229) return;
		if (e.shiftKey) return; // Shift+Enter = soft line break, browser default

		const block = currentBlock();
		if (!block) return;

		if (block.tagName === "LI") return;

		if (!isEmptyBlock(block)) return;

		e.preventDefault();

		const top = topLevelBlockOf(block);
		const p = document.createElement("p");
		p.innerHTML = "<br>";

		if (top === block) {
			if (block.tagName === "P") {
				// Empty paragraph: add a new line below it.
				top.after(p);
			} else {
				// Empty heading / quote / code block: convert it into a paragraph.
				top.replaceWith(p);
			}
		} else {
			// Empty block nested inside blockquote/pre wrapper: exit the wrapper.
			top.after(p);
			block.remove();
			if (isEmptyBlock(top) && !top.textContent.trim()) top.remove();
		}

		newBlockRef.current = p;
		placeCaretIn(p);
		showBlockMenuAt(p);
		setStatus(
			"New line — paragraph by default. Pick a block type or keep typing.",
		);
	};

	const applyBlockChoice = (tag) => {
		const p = newBlockRef.current;
		setBlockMenu(null);
		if (!p || !editorRef.current || !editorRef.current.contains(p)) return;
		placeCaretIn(p);
		if (tag === "p") {
			// already a paragraph — the default
		} else if (tag === "ul") {
			document.execCommand("insertUnorderedList", false, null);
		} else if (tag === "ol") {
			document.execCommand("insertOrderedList", false, null);
		} else {
			document.execCommand("formatBlock", false, tag);
		}
		saveSelection();
		editorRef.current.focus();
	};

	// ---- Link ------------------------------------------------------------------

	const openLinkModal = () => {
		saveSelection();
		const existing = findLinkAncestor();
		if (isEditableLink(existing)) {
			editingLinkRef.current = existing;
			setLinkText(existing.textContent);
			setLinkUrl(existing.getAttribute("href") || "");
			setLinkTarget(existing.getAttribute("target") || "_self");
			setLinkRel(existing.getAttribute("rel") || "");
			setLinkClass(existing.getAttribute("class") || "");
		} else {
			editingLinkRef.current = null;
			const sel = window.getSelection();
			setLinkText(sel ? sel.toString() : "");
			setLinkUrl("");
			setLinkTarget("_blank");
			setLinkRel("noopener noreferrer");
			setLinkClass("");
		}
		setShowLink(true);
	};

	// Picking "New tab" with no rel yet fills in the safe default, but a rel the
	// user already typed is never overwritten.
	const changeLinkTarget = (value) => {
		setLinkTarget(value);
		if (value === "_blank" && !linkRel.trim())
			setLinkRel("noopener noreferrer");
	};

	const closeLinkModal = () => {
		editingLinkRef.current = null;
		setShowLink(false);
	};

	const applyLinkAttributes = (a) => {
		setOrRemoveAttr(
			a,
			"target",
			linkTarget && linkTarget !== "_self" ? linkTarget : "",
		);
		setOrRemoveAttr(a, "rel", normalizeTokens(linkRel));
		setOrRemoveAttr(a, "class", normalizeTokens(linkClass));
	};

	const insertLink = () => {
		const url = linkUrl.trim();
		if (!url) return;
		const text = linkText.trim() || url;
		const existing = editingLinkRef.current;
		if (existing && existing.isConnected) {
			existing.setAttribute("href", url);
			// Rewriting textContent would drop bold/italic inside the link, so the
			// children are only replaced when the text actually changed.
			if (text !== existing.textContent) existing.textContent = text;
			applyLinkAttributes(existing);
			closeLinkModal();
			updateActiveFormats();
			setStatus("Link updated");
			return;
		}
		const a = document.createElement("a");
		a.href = url;
		a.textContent = text;
		applyLinkAttributes(a);
		insertNodeAtCursor(a);
		closeLinkModal();
		updateActiveFormats();
		setStatus("Link inserted");
	};

	const removeLink = () => {
		const a = editingLinkRef.current;
		if (a && a.isConnected) {
			a.replaceWith(...a.childNodes);
			setStatus("Link removed");
		}
		setLinkTip(null);
		closeLinkModal();
		updateActiveFormats();
	};

	// The status-bar URL never appears for links inside a contentEditable host,
	// so the editor shows its own tip under the hovered link.
	const updateLinkTip = (target) => {
		const editor = editorRef.current;
		const wrapper = wrapperRef.current;
		const a =
			target && typeof target.closest === "function"
				? target.closest("a[href]")
				: null;
		if (!editor || !wrapper || !a || !editor.contains(a)) {
			setLinkTip((prev) => (prev ? null : prev));
			return;
		}
		const href = a.getAttribute("href") || "";
		const rects = a.getClientRects();
		const rect = rects.length
			? rects[rects.length - 1]
			: a.getBoundingClientRect();
		const wrapRect = wrapper.getBoundingClientRect();
		const top = rect.bottom - wrapRect.top + 4;
		const left = Math.max(4, rect.left - wrapRect.left);
		setLinkTip((prev) =>
			prev && prev.href === href && prev.top === top && prev.left === left
				? prev
				: { href, top, left },
		);
	};

	// ---- Device upload ----------------------------------------------------------

	const onPickFiles = (e) => {
		const files = Array.prototype.slice.call(e.target.files || []);
		e.target.value = "";
		files.forEach(uploadOne);
	};

	const uploadOne = (file) => {
		const uploadId = generateUploadId();
		const blobUrl = URL.createObjectURL(file);
		const figure = buildUploadPlaceholder(file, blobUrl, uploadId);

		insertBlockAtCursor(figure);

		figure.scrollIntoView({ block: "nearest", behavior: "smooth" });
		setStatus("Uploading " + file.name + "…");

		const { res, xhr } = uploadFileToServer(
			file,
			file.name,
			{
				onProgress: (progress) => paintUploadProgress(uploadId, progress),
				onUploaded: () => paintUploadFinishing(uploadId),
			},
			auth,
			token,
			onModel,
		);

		uploadsRef.current.set(uploadId, { xhr, blobUrl, figure });

		res
			.then((data) => {
				const url = data && data.demo ? blobUrl : extractUploadUrl(data);
				if (!url)
					throw new Error(
						(data && data.message) ||
							"Upload succeeded but no URL was returned.",
					);
				// A demo response never persisted anything, so it has no id to track.
				const fileId = data && data.demo ? "" : extractUploadFileId(data);
				finishUpload(uploadId, url, file, !(data && data.demo), fileId);
				setStatusSafe("Uploaded " + file.name);
			})
			.catch((err) => {
				if (err?.name === "AbortError") {
					setStatusSafe("Upload cancelled");
					return;
				}

				failUpload(uploadId, err.message);
				setStatusSafe("Upload error: " + err.message);
			});
	};

	const buildUploadPlaceholder = (file, blobUrl, uploadId) => {
		const kind = guessKind(file.name, file.type);

		const figure = document.createElement("figure");
		figure.className = "my-2 upload-figure";
		figure.setAttribute("data-upload-id", uploadId);
		figure.setAttribute("data-upload-kind", kind);
		// Atomic while uploading: clicks hit the cancel button, not a text caret.
		figure.setAttribute("contenteditable", "false");

		const media = document.createElement("div");
		media.className = "upload-media";
		if (kind === "image") {
			const img = document.createElement("img");
			img.src = blobUrl;
			img.alt = file.name || "Uploading image";
			img.className = "img-fluid rounded w-100";
			media.appendChild(img);
		} else if (kind === "video") {
			const video = document.createElement("video");
			video.src = blobUrl;
			video.muted = true;
			video.playsInline = true;
			video.className = "w-100 rounded";
			media.appendChild(video);
		} else {
			// Audio and generic files have no useful still frame: show a name card.
			const card = document.createElement("div");
			card.className =
				"upload-file-card d-flex align-items-center gap-2 rounded border p-3";
			card.innerHTML =
				'<span class="fs-4 d-inline-flex">' +
				iconSvg(kind === "audio" ? "music" : "paperclip") +
				'</span><span class="text-truncate">' +
				escapeHtml(file.name) +
				"</span>";
			media.appendChild(card);
		}
		figure.appendChild(media);

		const overlay = document.createElement("div");
		overlay.className = "upload-overlay";
		overlay.setAttribute("role", "progressbar");
		overlay.setAttribute("aria-label", "Uploading " + file.name);
		overlay.setAttribute("aria-valuemin", "0");
		overlay.setAttribute("aria-valuemax", "100");
		overlay.setAttribute("aria-valuenow", "0");
		overlay.innerHTML =
			'<div class="upload-overlay-inner">' +
			'<p class="upload-percent">0%</p>' +
			'<div class="upload-bar"><span class="upload-bar-fill"></span></div>' +
			'<p class="upload-name text-truncate">' +
			escapeHtml(file.name) +
			"</p>" +
			"</div>";

		const cancel = document.createElement("button");
		cancel.type = "button";
		cancel.className = "btn btn-sm btn-light upload-cancel";
		cancel.innerHTML =
			iconSvg("xmark") + '<span class="visually-hidden">Cancel upload</span>';
		cancel.title = "Cancel upload";
		// Plain DOM listener: this node lives inside the contentEditable surface,
		// so React never owns it.
		cancel.addEventListener("click", (e) => {
			e.preventDefault();
			cancelUpload(uploadId);
		});
		overlay.appendChild(cancel);

		figure.appendChild(overlay);
		return figure;
	};

	const uploadFigure = (uploadId) => {
		const editor = editorRef.current;
		if (!editor) return null;
		return editor.querySelector('[data-upload-id="' + uploadId + '"]');
	};

	const paintUploadProgress = (uploadId, progress) => {
		const figure = uploadFigure(uploadId);
		if (!figure) return;
		const overlay = figure.querySelector(".upload-overlay");
		const percent = figure.querySelector(".upload-percent");
		const fill = figure.querySelector(".upload-bar-fill");
		if (percent) percent.textContent = progress + "%";
		if (fill) fill.style.width = progress + "%";
		if (overlay) overlay.setAttribute("aria-valuenow", String(progress));
	};

	const paintUploadFinishing = (uploadId) => {
		const figure = uploadFigure(uploadId);
		if (!figure) return;
		figure.setAttribute("data-upload-state", "finishing");
		const percent = figure.querySelector(".upload-percent");
		if (percent) percent.textContent = "Finishing…";
	};

	// Swap the temporary blob for the stored file and drop the overlay, leaving
	// exactly the same markup a File Manager insertion produces.
	const finishUpload = (uploadId, url, file, revoke, fileId) => {
		const entry = uploadsRef.current.get(uploadId);
		const figure = uploadFigure(uploadId);
		uploadsRef.current.delete(uploadId);
		// A demo upload keeps the local blob as its permanent src, so it can never
		// be revoked here. Hand it to the kept set instead of dropping it with the
		// upload entry, or nothing is left holding it at unmount.
		if (!revoke && entry) keptBlobsRef.current.add(entry.blobUrl);
		if (!figure) {
			if (revoke && entry) URL.revokeObjectURL(entry.blobUrl);
			return;
		}
		const { node, block } = buildEmbedNode(url, file.name, file.type, fileId);
		if (block) {
			figure.replaceWith(node);
		} else {
			const p = document.createElement("p");
			p.appendChild(node);
			figure.replaceWith(p);
		}
		// Only safe once the final src no longer points at the blob.
		if (revoke && entry) URL.revokeObjectURL(entry.blobUrl);
		syncContent();
	};

	// Keep the preview on screen and turn the overlay into an error state with a
	// retry, so a failed file is never silently lost.
	const failUpload = (uploadId, message) => {
		const figure = uploadFigure(uploadId);

		if (!figure) {
			const entry = uploadsRef.current.get(uploadId);
			if (entry) URL.revokeObjectURL(entry.blobUrl);
			uploadsRef.current.delete(uploadId);
			return;
		}
		figure.setAttribute("data-upload-state", "error");
		const overlay = figure.querySelector(".upload-overlay");
		if (!overlay) return;
		overlay.removeAttribute("role");
		overlay.innerHTML =
			'<div class="upload-overlay-inner">' +
			'<p class="upload-percent">' +
			iconSvg("warning") +
			"</p>" +
			'<p class="upload-name">' +
			escapeHtml(message || "Upload failed") +
			"</p>" +
			"</div>";
		const remove = document.createElement("button");
		remove.type = "button";
		remove.className = "btn btn-sm btn-light upload-cancel";
		remove.innerHTML =
			iconSvg("trash") +
			'<span class="visually-hidden">Remove failed upload</span>';
		remove.title = "Remove";
		remove.addEventListener("click", (e) => {
			e.preventDefault();
			cancelUpload(uploadId);
		});
		overlay.appendChild(remove);
	};

	// Abort (if still running) and pull the placeholder back out of the content.
	const cancelUpload = (uploadId) => {
		const entry = uploadsRef.current.get(uploadId);
		if (entry) {
			entry.xhr.abort();
			URL.revokeObjectURL(entry.blobUrl);
			uploadsRef.current.delete(uploadId);
		}
		const figure = uploadFigure(uploadId);
		if (figure) figure.remove();
		syncContent();
	};

	// ---- Embedding ----------------------------------------------------------------

	// Captions are inert for the same reason slide captions are: they label the
	// media rather than being body copy, so `contenteditable="false"` keeps them
	// from being typed into, selected into, or half-deleted. Bootstrap's own
	// `.figure-caption` does the styling, so the blog renders it unchanged, and
	// the class is what the save/load pass matches on — the API strips `data-*`.
	//
	// The element is a <div>, not a <figcaption>: the API's sanitiser drops
	// `figcaption` on write and keeps only its inner text, which would turn a
	// caption into a stray line under the image that no longer re-locks on
	// load. A classed <div> is the same shape the carousel captions already
	// round-trip through, and `.figure-caption` still gives Bootstrap styling.
	const buildFigureCaption = (text) => {
		const label = captionTextOf(text);
		// No name means no caption, rather than an empty bar under the image.
		if (!label) return null;
		const cap = document.createElement("div");
		cap.className = "figure-caption mt-1";
		cap.setAttribute("contenteditable", "false");
		cap.textContent = label;
		return cap;
	};

	const buildEmbedNode = (url, name, mime, fileId) => {
		const kind = guessKind(url, mime);
		let node;
		if (kind === "image") {
			node = document.createElement("img");
			node.src = url;
			// Screen readers get the same label a sighted reader sees, minus the
			// file extension.
			node.alt = captionTextOf(name) || "Uploaded image";
			node.className = "img-fluid rounded my-2";
		} else if (kind === "video") {
			node = document.createElement("video");
			node.src = url;
			node.controls = true;
			node.className = "w-100 rounded my-2";
		} else if (kind === "audio") {
			node = document.createElement("audio");
			node.src = url;
			node.controls = true;
			node.className = "w-100 my-2";
		} else {
			node = document.createElement("a");
			node.href = url;
			node.target = "_blank";
			node.rel = "noopener noreferrer";
			node.className =
				"d-inline-flex align-items-center gap-2 my-2 text-decoration-none";
			// Inline SVG, NOT an fa- <i>: FA SVG+JS rewriting the icon inside the
			// contentEditable is what froze PDF/file embeds.
			node.innerHTML = iconSvg("paperclip") + escapeHtml(name || url);
		}
		// The id rides on the media element (never the <figure>), so an emptied
		// wrapper left behind by an edit can't keep reporting a deleted file.
		if (fileId) node.setAttribute("data-file-id", fileId);
		if (kind === "image" || kind === "video" || kind === "audio") {
			const fig = document.createElement("figure");
			fig.className = "figure d-block my-2";
			fig.appendChild(node);
			const cap = buildFigureCaption(name);
			if (cap) fig.appendChild(cap);
			return { node: fig, block: true };
		}
		return { node, block: false };
	};

	const embedByUrl = (url, name, mime, fileId) => {
		const { node, block } = buildEmbedNode(url, name, mime, fileId);
		if (block) insertBlockAtCursor(node);
		else insertNodeAtCursor(node);
	};

	// ---- Multi-file insertion ---------------------------------------------------

	const toggleFileSelection = (item) => {
		const url = fileUrlOf(item);
		if (!url) return;
		setFileSelection((prev) => {
			const exists = prev.some((f) => f.url === url);
			if (exists) return prev.filter((f) => f.url !== url);
			return [
				...prev,
				{
					id: fileIdOf(item),
					url,
					name: fileNameOf(item),
					kind: guessKind(url),
				},
			];
		});
	};

	const insertSelectedFiles = () => {
		const files = fileSelection;
		if (!files.length) return;
		restoreSelection();

		const allImages = files.every((f) => f.kind === "image");
		if (files.length === 1 || !allImages || imageLayout === "stacked") {
			// One below the other; non-images embed with their own element type.
			for (const f of files) embedByUrl(f.url, f.name, undefined, f.id);
		} else if (imageLayout === "gallery") {
			insertImageGallery(files);
		} else if (imageLayout === "carousel") {
			insertImageCarousel(files);
		}

		setShowFiles(false);
		setFileSelection([]);
		setStatus(
			"Inserted " + files.length + " file" + (files.length > 1 ? "s" : ""),
		);
	};

	const insertImageGallery = (files) => {
		const row = document.createElement("div");
		row.className = "row g-2 my-2";
		const col = files.length >= 3 ? "col-6 col-md-4" : "col-6";
		for (const f of files) {
			// Each tile is a <figure> so the caption belongs to its image. `mb-0`
			// leaves the row's own gutters in charge of the spacing.
			const cell = document.createElement("figure");
			cell.className = col + " figure d-block mb-0";

			// A fixed ratio replaces the old `h-100` stretch: with a caption below
			// it, stretching the image to the full column height would push the
			// tile past the row. The ratio box keeps every image the same height
			// whether or not its neighbour has a caption.
			const frame = document.createElement("div");
			frame.className = "ratio ratio-4x3";

			const img = document.createElement("img");
			img.src = f.url;
			img.alt = captionTextOf(f.name) || "Gallery image";
			img.className = "img-fluid rounded w-100 h-100 object-fit-cover";
			if (f.id) img.setAttribute("data-file-id", f.id);

			frame.appendChild(img);
			cell.appendChild(frame);
			const cap = buildFigureCaption(f.name);
			if (cap) cell.appendChild(cap);
			row.appendChild(cell);
		}
		insertBlockAtCursor(row);
	};

	const insertImageCarousel = (files) => {
		const id = "carousel-" + Math.random().toString(36).slice(2, 9);
		const carousel = document.createElement("div");
		carousel.id = id;
		carousel.className = "carousel slide my-3";
		carousel.setAttribute("data-bs-ride", "carousel");
		// Keep the carousel atomic inside the editor so clicks hit the controls,
		// not the text caret.
		carousel.setAttribute("contenteditable", "false");

		let indicators = '<div class="carousel-indicators">';
		let inner = '<div class="carousel-inner rounded">';
		files.forEach((f, i) => {
			indicators +=
				'<button type="button" data-bs-target="#' +
				id +
				'" data-bs-slide-to="' +
				i +
				'"' +
				(i === 0 ? ' class="active" aria-current="true"' : "") +
				' aria-label="Slide ' +
				(i + 1) +
				'"></button>';
			// The whole caption is inert: `contenteditable="false"` on the wrapper
			// covers its descendants too, so neither the box nor its text can be
			// edited, selected into, or backspaced away. The label comes from the
			// file name. Styled with Bootstrap utilities only, so it renders the
			// same on the blog.
			const caption =
				// `mb-4` + `z-3` keep the caption clear of the indicators, which share
				// the bottom of the slide and would otherwise swallow clicks on it.
				'<div class="carousel-caption z-3 mb-4 bg-dark bg-opacity-50 rounded px-2 py-1" contenteditable="false">' +
				'<p class="mb-0 small">' +
				escapeHtml(captionTextOf(f.name)) +
				"</p></div>";
			inner +=
				'<div class="carousel-item' +
				(i === 0 ? " active" : "") +
				'"><img src="' +
				escapeHtml(f.url) +
				'" class="d-block w-100" alt="' +
				escapeHtml(f.name || "Slide " + (i + 1)) +
				'"' +
				(f.id ? ' data-file-id="' + escapeHtml(f.id) + '"' : "") +
				" />" +
				caption +
				"</div>";
		});
		indicators += "</div>";
		inner += "</div>";

		const controls =
			'<button class="carousel-control-prev" type="button" data-bs-target="#' +
			id +
			'" data-bs-slide="prev"><span class="carousel-control-prev-icon" aria-hidden="true"></span><span class="visually-hidden">Previous</span></button>' +
			'<button class="carousel-control-next" type="button" data-bs-target="#' +
			id +
			'" data-bs-slide="next"><span class="carousel-control-next-icon" aria-hidden="true"></span><span class="visually-hidden">Next</span></button>';

		carousel.innerHTML = indicators + inner + controls;
		// insertBlockAtCursor also creates the paragraph after the carousel so
		// the user can keep typing below it.
		insertBlockAtCursor(carousel);
	};

	// A mention is an <a> pointing at /profile/<id>/<username>. Users with no id
	// have nowhere to point at, so those fall back to the original plain span.
	const embedUser = (user) => {
		const name = user.name || user.username || "Unknown";
		const username = user.username || "";
		const userId = user._id ? String(user._id) : "";
		const handle = username || name;
		const avatar = userAvatarOf(user);

		const chip = document.createElement(userId ? "a" : "span");
		chip.className = "user-chip text-decoration-none";
		chip.setAttribute("contenteditable", "false");
		chip.setAttribute("data-user-id", userId);
		chip.setAttribute("data-username", handle);
		if (userId) {
			chip.setAttribute("href", profileHref(userId, handle));
			chip.setAttribute("target", "_blank");
			chip.setAttribute("rel", "noopener noreferrer");
		}

		let inner = "";
		if (avatar) {
			inner +=
				'<img src="' +
				escapeHtml(avatar) +
				'" alt="" crossorigin="anonymous" />';
		} else {
			// Inline SVG, NOT an fa- <i>: FA SVG+JS rewriting the icon inside the
			// contentEditable is what froze mentions of avatar-less users.
			inner += iconSvg("user");
		}
		inner += "<span>@" + escapeHtml(handle) + "</span>";
		chip.innerHTML = inner;
		insertNodeAtCursor(chip);
		insertNodeAtCursor(document.createTextNode("\u00A0"));
	};

	// The API sanitises on write and drops every data-* attribute, so a saved
	// draft comes back without the ids the side-channel fields are built from.
	// Both are recoverable: the mention id still sits in its /profile/<id>/<user>
	// href, and an embed can be matched back to its file by URL. Putting them
	// back on load is what keeps an untouched edit from posting empty arrays.
	const rehydrateStrippedIds = () => {
		const editor = editorRef.current;
		if (!editor) return;

		editor.querySelectorAll('a[href*="/profile/"]').forEach((link) => {
			if ((link.getAttribute("data-user-id") || "").trim()) return;
			// A mention always reads "@handle"; a profile link written by hand in
			// the middle of a sentence is left as the plain link it is.
			const isChip =
				link.classList.contains("user-chip") ||
				link.textContent.trim().startsWith("@");
			if (!isChip) return;
			const match = (link.getAttribute("href") || "").match(PROFILE_HREF_RE);
			if (!match) return;
			const userId = safeDecode(match[1] || "");
			if (!userId) return;
			const username =
				safeDecode(match[2] || "") || link.textContent.trim().replace(/^@/, "");
			link.setAttribute("data-user-id", userId);
			link.setAttribute("data-username", username);
			link.classList.add("user-chip");
			link.setAttribute("contenteditable", "false");
		});

		// Re-lock captions on load. Matched by structure because the API strips
		// data-* attributes. Any inner `contenteditable` is cleared as well, so
		// posts saved while captions were editable become inert too.
		editor
			.querySelectorAll(".carousel-caption, .figure-caption")
			.forEach((box) => {
				box.setAttribute("contenteditable", "false");
				box.querySelectorAll("[contenteditable]").forEach((node) => {
					node.removeAttribute("contenteditable");
					node.removeAttribute("data-placeholder");
				});
			});

		if (!fileIdByUrl.size) return;
		editor
			.querySelectorAll(
				"img[src], video[src], audio[src], source[src], a[href]",
			)
			.forEach((node) => {
				if ((node.getAttribute("data-file-id") || "").trim()) return;
				const url = node.getAttribute("src") || node.getAttribute("href") || "";
				const fileId = fileIdByUrl.get(normalizeFileUrl(url));
				if (fileId) node.setAttribute("data-file-id", fileId);
			});
	};

	// Drafts saved before mentions were links still hold <span class="user-chip">.
	// Rewriting them on load makes existing content clickable too.
	const upgradeUserChips = () => {
		const editor = editorRef.current;
		if (!editor) return;
		editor.querySelectorAll("span.user-chip").forEach((span) => {
			const userId = (span.getAttribute("data-user-id") || "").trim();
			if (!userId) return;
			const handle = (
				span.getAttribute("data-username") ||
				span.textContent ||
				""
			)
				.trim()
				.replace(/^@/, "");
			const a = document.createElement("a");
			a.className = "user-chip text-decoration-none";
			a.setAttribute("contenteditable", "false");
			a.setAttribute("data-user-id", userId);
			a.setAttribute("data-username", handle);
			a.setAttribute("href", profileHref(userId, handle));
			a.setAttribute("target", "_blank");
			a.setAttribute("rel", "noopener noreferrer");
			a.innerHTML = span.innerHTML;
			span.replaceWith(a);
		});
	};

	// A browser never follows a link inside a contentEditable host, so the click
	// is forwarded by hand. New tab keeps the in-progress draft on screen.
	const handleEditorClick = (e) => {
		const target = e.target;
		if (!target || typeof target.closest !== "function") return;
		// Images, videos, audio, galleries and carousels can't hold a caret, so a
		// click selects them for the classes dialog instead.
		const media = mediaTargetFrom(target);
		if (media) selectMedia(media);
		else clearMediaSelection();
		const chip = target.closest("a.user-chip");
		if (!chip || !editorRef.current || !editorRef.current.contains(chip))
			return;
		const href = chip.getAttribute("href");
		if (!href) return;
		e.preventDefault();
		window.open(href, "_blank", "noopener,noreferrer");
	};

	// ---- File manager -----------------------------------------------------------

	const openFileManager = () => {
		saveSelection();
		setFileSelection([]);
		setImageLayout("stacked");
		setShowFiles(true);
		if (!fileState.items.length) loadFiles(1);
	};

	const loadFiles = async (page) => {
		setFileState((s) => ({ ...s, loading: true, error: "" }));
		try {
			// fetchurl(url, method, cache, bodyData, signal, multipart, isRemote)
			const json = await fetchurl(
				`/global/files?page=${page}&limit=28`,
				"GET",
				"no-cache",
				{},
				null,
				false,
				false,
			);
			if (!json || !Array.isArray(json.data)) {
				throw new Error((json && json.message) || "Failed to load files");
			}
			if (!isMountedRef.current) return;
			setFileState({
				items: json.data || [],
				page: (json.pagination && json.pagination.current) || page,
				totalPages: (json.pagination && json.pagination.totalpages) || 1,
				loading: false,
				error: "",
			});
		} catch (err) {
			if (!isMountedRef.current) return;
			setFileState((s) => ({ ...s, loading: false, error: err.message }));
		}
	};

	// ---- Users --------------------------------------------------------------------

	const openUsers = () => {
		saveSelection();
		setShowUsers(true);
		if (!userState.items.length) loadUsers(1);
	};

	const loadUsers = async (page) => {
		setUserState((s) => ({ ...s, loading: true, error: "" }));
		try {
			// fetchurl(url, method, cache, bodyData, signal, multipart, isRemote)
			const json = await fetchurl(
				`/global/users?page=${page}`,
				"GET",
				"no-cache",
				{},
				null,
				false,
				false,
			);
			if (!json || !Array.isArray(json.data)) {
				throw new Error(
					(json && json.message) ||
						"Failed to load users. Check your xAuthToken cookie.",
				);
			}
			if (!isMountedRef.current) return;
			setUserState({
				items: json.data || [],
				page: (json.pagination && json.pagination.current) || page,
				totalPages: (json.pagination && json.pagination.totalpages) || 1,
				loading: false,
				error: "",
			});
		} catch (err) {
			if (!isMountedRef.current) return;
			setUserState((s) => ({ ...s, loading: false, error: err.message }));
		}
	};

	// ---- @mention autocomplete ----------------------------------------------------

	// Matches an "@query" token that ends exactly at the caret. Group 1 is the
	// boundary before the @, group 2 the typed query.
	const MENTION_RE = /(^|[\s\u00A0(>])@([\w.-]*)$/;

	// Users filtered by what's typed after the @.
	const mentionMatches = mention
		? userState.items
				.filter((u) => {
					const q = mention.query.toLowerCase();
					if (!q) return true;
					return (
						(u.username || "").toLowerCase().includes(q) ||
						(u.name || "").toLowerCase().includes(q) ||
						(u.email || "").toLowerCase().includes(q)
					);
				})
				.slice(0, 6)
		: [];

	// Runs on keyup/mouseup: shows the user dropdown while the caret sits at
	// the end of an "@..." token, hides it otherwise.
	const detectMention = () => {
		const editor = editorRef.current;
		const wrapper = wrapperRef.current;
		const sel = window.getSelection();
		if (
			!editor ||
			!wrapper ||
			!sel ||
			sel.rangeCount === 0 ||
			!sel.isCollapsed
		) {
			setMention(null);
			return;
		}
		const node = sel.anchorNode;
		if (!node || node.nodeType !== 3 || !editor.contains(node)) {
			setMention(null);
			return;
		}
		// Never trigger inside code, links, or an existing user chip.
		let el = node.parentNode;
		while (el && el !== editor) {
			const tag = el.tagName;
			if (
				tag === "CODE" ||
				tag === "PRE" ||
				tag === "A" ||
				(el.classList && el.classList.contains("user-chip"))
			) {
				setMention(null);
				return;
			}
			el = el.parentNode;
		}
		const m = MENTION_RE.exec(node.nodeValue.slice(0, sel.anchorOffset));
		if (!m) {
			setMention(null);
			return;
		}
		const rect = sel.getRangeAt(0).cloneRange().getBoundingClientRect();
		const wrapRect = wrapper.getBoundingClientRect();
		setMention({
			top: rect.bottom - wrapRect.top + 4,
			left: Math.min(rect.left - wrapRect.left, wrapper.clientWidth - 280),
			query: m[2],
		});
		setMentionIndex(0);
		// Fetch the users from the DB the first time an @ is typed.
		if (!userState.items.length && !userState.loading) loadUsers(1);
	};

	// Replaces the typed "@query" with the chosen user's chip.
	const applyMention = (user) => {
		const sel = window.getSelection();
		if (sel && sel.rangeCount > 0) {
			const node = sel.anchorNode;
			if (node && node.nodeType === 3) {
				const m = MENTION_RE.exec(node.nodeValue.slice(0, sel.anchorOffset));
				if (m) {
					const start = m.index + m[1].length;
					const del = document.createRange();
					del.setStart(node, start);
					del.setEnd(node, sel.anchorOffset);
					del.deleteContents();
					const caret = document.createRange();
					caret.setStart(node, Math.min(start, node.nodeValue.length));
					caret.collapse(true);
					sel.removeAllRanges();
					sel.addRange(caret);
					saveSelection();
				}
			}
		}
		embedUser(user);
		setMention(null);
		setStatus("Mentioned @" + (user.username || user.name || "user"));
		if (editorRef.current) editorRef.current.focus();
	};

	// ---- Live code snippets ---------------------------------------------------------

	const openSnippet = () => {
		saveSelection();
		setSnippet({
			html: "",
			css: "",
			js: "",
			head: "",
			cssUrls: "",
			jsUrls: "",
		});
		setShowSnippet(true);
	};

	// Parses a textarea of URLs (one per line), keeping only valid http(s) ones.
	const parseResourceUrls = (text) => {
		return (text || "")
			.split(/\r?\n/)
			.map((l) => l.trim())
			.filter((l) => {
				if (!/^https?:\/\//i.test(l)) return false;
				try {
					new URL(l);
					return true;
				} catch (_) {
					return false;
				}
			});
	};

	const insertSnippet = () => {
		const safeJs = (snippet.js || "").replace(/<\/script/gi, "<\\/script");
		const cssLinks = parseResourceUrls(snippet.cssUrls)
			.map((u) => '<link rel="stylesheet" href="' + escapeHtml(u) + '">')
			.join("");
		const jsScripts = parseResourceUrls(snippet.jsUrls)
			.map((u) => '<script src="' + escapeHtml(u) + '"></script>')
			.join("");
		const doc =
			'<!doctype html><html><head><meta charset="utf-8">' +
			(snippet.head || "") +
			cssLinks +
			"<style>" +
			(snippet.css || "") +
			"</style></head><body>" +
			(snippet.html || "") +
			jsScripts +
			"<script>" +
			safeJs +
			"</script></body></html>";

		const fig = document.createElement("figure");
		fig.className = "code-snippet my-3";
		fig.setAttribute("contenteditable", "false");
		// Keep the raw sources on the element so they survive save/load.
		fig.setAttribute(
			"data-snippet-html",
			encodeURIComponent(snippet.html || ""),
		);
		fig.setAttribute("data-snippet-css", encodeURIComponent(snippet.css || ""));
		fig.setAttribute("data-snippet-js", encodeURIComponent(snippet.js || ""));
		fig.setAttribute(
			"data-snippet-head",
			encodeURIComponent(snippet.head || ""),
		);
		fig.setAttribute(
			"data-snippet-css-urls",
			encodeURIComponent(snippet.cssUrls || ""),
		);
		fig.setAttribute(
			"data-snippet-js-urls",
			encodeURIComponent(snippet.jsUrls || ""),
		);

		const iframe = document.createElement("iframe");
		iframe.className = "w-100 border rounded";
		iframe.style.height = "260px";
		iframe.style.background = "#fff";
		iframe.setAttribute("title", "Live code snippet");
		iframe.setAttribute("loading", "lazy");
		iframe.setAttribute("sandbox", "allow-scripts");
		iframe.setAttribute("srcdoc", doc);
		fig.appendChild(iframe);

		const cap = document.createElement("figcaption");
		cap.className = "small text-body-secondary mt-1";
		const parts = [
			"HTML",
			snippet.css.trim() && "CSS",
			snippet.js.trim() && "JS",
			parseResourceUrls(snippet.cssUrls).length +
				parseResourceUrls(snippet.jsUrls).length >
				0 && "external resources",
		].filter(Boolean);
		cap.innerHTML =
			'<i class="bi bi-braces me-1"></i>Live snippet (' +
			parts.join(" + ") +
			")";
		fig.appendChild(cap);

		insertBlockAtCursor(fig);
		setShowSnippet(false);
		setStatus("Code snippet inserted");
	};

	// ---- Tables ---------------------------------------------------------------------

	const DEFAULT_TABLE_CLASS = "table table-bordered align-middle";

	const newCell = (tag, text) => {
		const cell = document.createElement(tag);
		if (text) cell.textContent = text;
		else cell.innerHTML = "<br>";
		return cell;
	};

	// Walks up from the caret to the table / cell it sits in.
	const closestInEditor = (tagNames) => {
		const editor = editorRef.current;
		const sel = window.getSelection();
		if (!editor || !sel || sel.rangeCount === 0) return null;
		let node = sel.anchorNode;
		if (!node || !editor.contains(node)) return null;
		if (node.nodeType === 3) node = node.parentNode;
		while (node && node !== editor) {
			if (tagNames.indexOf(node.tagName) !== -1) return node;
			node = node.parentNode;
		}
		return null;
	};

	const currentTable = () => closestInEditor(["TABLE"]);
	const currentCell = () => closestInEditor(["TD", "TH"]);

	// Shows the floating table toolbar whenever the caret is inside a table.
	const detectTable = () => {
		const wrapper = wrapperRef.current;
		const table = currentTable();
		activeTableRef.current = table;
		if (!table || !wrapper) {
			setTableBar((prev) => (prev ? null : prev));
			return;
		}
		const rect = table.getBoundingClientRect();
		const wrapRect = wrapper.getBoundingClientRect();
		const above = rect.top - wrapRect.top - 44;
		// Above the table normally, but moved below it when the table is flush
		// with the top of the editor and the bar would cover the header row.
		const top = above < 4 ? rect.bottom - wrapRect.top + 6 : above;
		const left = Math.max(4, rect.left - wrapRect.left);
		// selectionchange fires on every caret move, so only re-render when the
		// bar actually needs to move.
		setTableBar((prev) =>
			prev && Math.abs(prev.top - top) < 0.5 && Math.abs(prev.left - left) < 0.5
				? prev
				: { top, left },
		);
	};

	const tableWrapperOf = (table) => {
		const parent = table.parentNode;
		return parent &&
			parent.classList &&
			parent.classList.contains("editor-table")
			? parent
			: null;
	};

	const headerRowOf = (table) => (table.tHead ? table.tHead.rows[0] : null);
	const bodyOf = (table) => {
		if (table.tBodies[0]) return table.tBodies[0];
		const body = document.createElement("tbody");
		table.appendChild(body);
		return body;
	};

	// Grows/shrinks an existing table to `rows` x `cols` and syncs the header row,
	// keeping whatever the user already typed in the surviving cells.
	const applyTableShape = (table, rows, cols, header) => {
		if (header && !table.tHead) {
			const thead = document.createElement("thead");
			const tr = document.createElement("tr");
			for (let c = 0; c < cols; c++) tr.appendChild(newCell("th"));
			thead.appendChild(tr);
			table.insertBefore(thead, table.firstChild);
		} else if (!header && table.tHead) {
			table.removeChild(table.tHead);
		}

		// Column count, every section.
		Array.from(table.rows).forEach((row) => {
			const isHeaderRow = table.tHead && row.parentNode === table.tHead;
			while (row.cells.length > cols) row.deleteCell(-1);
			while (row.cells.length < cols)
				row.appendChild(newCell(isHeaderRow ? "th" : "td"));
		});

		// Body row count.
		const body = bodyOf(table);
		while (body.rows.length > rows) body.deleteRow(-1);
		while (body.rows.length < rows) {
			const tr = body.insertRow(-1);
			for (let c = 0; c < cols; c++) tr.appendChild(newCell("td"));
		}
	};

	const applyTableCaption = (table, text) => {
		const caption = table.querySelector("caption");
		if (text) {
			if (caption) caption.textContent = text;
			else {
				const cap = document.createElement("caption");
				cap.textContent = text;
				table.insertBefore(cap, table.firstChild);
			}
		} else if (caption) {
			caption.remove();
		}
	};

	const openTableModal = () => {
		saveSelection();
		setTableModal({
			mode: "insert",
			rows: 3,
			cols: 3,
			className: DEFAULT_TABLE_CLASS,
			header: true,
			responsive: true,
			caption: "",
		});
	};

	// Reads the live table back into the dialog so rows, columns, classes and
	// caption can all be changed after insertion.
	const openTableEditor = () => {
		const table = activeTableRef.current;
		if (!table) return;
		saveSelection();
		const header = !!table.tHead;
		const body = table.tBodies[0];
		const firstRow = table.rows[0];
		setTableModal({
			mode: "edit",
			rows: body ? body.rows.length : 0,
			cols: firstRow ? firstRow.cells.length : 0,
			className: table.className,
			header,
			responsive: !!tableWrapperOf(table),
			caption: (table.querySelector("caption") || {}).textContent || "",
		});
	};

	const applyTableModal = () => {
		if (!tableModal) return;
		const rows = Math.max(1, Math.min(50, Number(tableModal.rows) || 1));
		const cols = Math.max(1, Math.min(20, Number(tableModal.cols) || 1));
		const className = tableModal.className.trim() || DEFAULT_TABLE_CLASS;

		if (tableModal.mode === "insert") {
			const table = document.createElement("table");
			table.className = className;
			if (tableModal.header) {
				const thead = document.createElement("thead");
				const tr = document.createElement("tr");
				for (let c = 0; c < cols; c++)
					tr.appendChild(newCell("th", "Header " + (c + 1)));
				thead.appendChild(tr);
				table.appendChild(thead);
			}
			const body = document.createElement("tbody");
			for (let r = 0; r < rows; r++) {
				const tr = document.createElement("tr");
				for (let c = 0; c < cols; c++) tr.appendChild(newCell("td"));
				body.appendChild(tr);
			}
			table.appendChild(body);
			applyTableCaption(table, tableModal.caption.trim());

			let node = table;
			if (tableModal.responsive) {
				const wrap = document.createElement("div");
				wrap.className = "table-responsive editor-table my-3";
				wrap.appendChild(table);
				node = wrap;
			} else {
				table.classList.add("editor-table");
			}
			insertBlockAtCursor(node);
			const firstCell = table.querySelector("th,td");
			if (firstCell) placeCaretIn(firstCell);
			setStatus(rows + " x " + cols + " table inserted");
		} else {
			const table = activeTableRef.current;
			if (table) {
				table.className = className;
				applyTableShape(table, rows, cols, tableModal.header);
				applyTableCaption(table, tableModal.caption.trim());

				const wrap = tableWrapperOf(table);
				if (tableModal.responsive && !wrap) {
					const div = document.createElement("div");
					div.className = "table-responsive editor-table my-3";
					table.replaceWith(div);
					div.appendChild(table);
					table.classList.remove("editor-table");
				} else if (!tableModal.responsive && wrap) {
					wrap.replaceWith(table);
					table.classList.add("editor-table");
				}
				setStatus("Table updated");
				detectTable();
			}
		}
		setTableModal(null);
		if (editorRef.current) editorRef.current.focus();
	};

	const tableAddRow = (below = true) => {
		restoreSelection();
		const table = currentTable();
		const cell = currentCell();
		if (!table || !cell) return;
		const row = cell.parentNode;
		const inHeader = !!table.tHead && row.parentNode === table.tHead;
		// Never add a second row above the header row.
		const index = inHeader || below ? row.rowIndex + 1 : row.rowIndex;
		const cols = row.cells.length;
		const tr = table.insertRow(Math.min(index, table.rows.length));
		for (let c = 0; c < cols; c++) tr.appendChild(newCell("td"));
		placeCaretIn(tr.cells[0]);
		setStatus("Row added");
	};

	const tableDeleteRow = () => {
		restoreSelection();
		const table = currentTable();
		const cell = currentCell();
		if (!table || !cell) return;
		const row = cell.parentNode;
		if (table.rows.length <= 1) {
			deleteTable();
			return;
		}
		const fallback =
			table.rows[row.rowIndex + 1] || table.rows[row.rowIndex - 1] || null;
		row.parentNode.removeChild(row);
		if (fallback && fallback.cells[0]) placeCaretIn(fallback.cells[0]);
		detectTable();
		setStatus("Row deleted");
	};

	const tableAddColumn = (after = true) => {
		restoreSelection();
		const table = currentTable();
		const cell = currentCell();
		if (!table || !cell) return;
		const index = cell.cellIndex + (after ? 1 : 0);
		Array.from(table.rows).forEach((row) => {
			const isHeaderRow = !!table.tHead && row.parentNode === table.tHead;
			row.insertBefore(
				newCell(isHeaderRow ? "th" : "td"),
				row.cells[index] || null,
			);
		});
		const target = (headerRowOf(table) || table.rows[0]).cells[index];
		if (target) placeCaretIn(target);
		setStatus("Column added");
	};

	const tableDeleteColumn = () => {
		restoreSelection();
		const table = currentTable();
		const cell = currentCell();
		if (!table || !cell) return;
		const index = cell.cellIndex;
		const firstRow = table.rows[0];
		if (!firstRow || firstRow.cells.length <= 1) {
			deleteTable();
			return;
		}
		Array.from(table.rows).forEach((row) => {
			if (row.cells[index]) row.deleteCell(index);
		});
		detectTable();
		setStatus("Column deleted");
	};

	const deleteTable = () => {
		const table = activeTableRef.current || currentTable();
		if (!table) return;
		(tableWrapperOf(table) || table).remove();
		activeTableRef.current = null;
		setTableBar(null);
		setStatus("Table deleted");
		if (editorRef.current) editorRef.current.focus();
	};

	// ---- List nesting ---------------------------------------------------------

	// Nesting moves the <li> element itself between lists, so the writer's own
	// markup is preserved — no wrapper divs, no re-created items, no lost caret.

	const isListEl = (el) => !!el && (el.tagName === "UL" || el.tagName === "OL");

	const currentListItem = () => {
		const editor = editorRef.current;
		const sel = window.getSelection();
		const node = sel && sel.rangeCount > 0 ? sel.anchorNode : null;
		const el = node && (node.nodeType === 1 ? node : node.parentElement);
		if (!editor || !el || !editor.contains(el)) return null;
		const li = el.closest("li");
		return li && editor.contains(li) ? li : null;
	};

	// A trailing <ul>/<ol> inside an <li> is where its children live. Reuse it
	// when there is one so repeated indents don't stack empty sibling lists.
	const childListOf = (li, type) => {
		const last = li.lastElementChild;
		if (isListEl(last)) return last;
		const list = document.createElement(type);
		li.appendChild(list);
		return list;
	};

	const indentListItem = (li) => {
		const prev = li.previousElementSibling;
		// The first item of a list has nothing to become a child of.
		if (!prev || prev.tagName !== "LI") return false;
		childListOf(prev, li.parentElement.tagName).appendChild(li);
		return true;
	};

	const outdentListItem = (li) => {
		const list = li.parentElement;
		const parentLi = list && list.parentElement;
		// Already at the top level of the list.
		if (!isListEl(list) || !parentLi || parentLi.tagName !== "LI") return false;

		// Items below the promoted one become its children, so their depth
		// relative to the surrounding text does not change.
		const following = [];
		for (let n = li.nextElementSibling; n; n = n.nextElementSibling)
			following.push(n);
		if (following.length) {
			const sub = childListOf(li, list.tagName);
			following.forEach((item) => sub.appendChild(item));
		}

		parentLi.after(li);
		if (!list.children.length) list.remove();
		return true;
	};

	// Collapse the caret back onto a remembered position. Clamped because the
	// node may have been normalised while the item moved.
	const collapseCaretTo = (node, offset) => {
		if (!node || !node.isConnected) return false;
		const sel = window.getSelection();
		if (!sel) return false;
		const limit =
			node.nodeType === 3 ? node.nodeValue.length : node.childNodes.length;
		const range = document.createRange();
		range.setStart(node, Math.min(offset, limit));
		range.collapse(true);
		sel.removeAllRanges();
		sel.addRange(range);
		return true;
	};

	// Tab / Shift+Tab inside a list, and the toolbar's indent buttons.
	const nestListItem = (outdent) => {
		const li = currentListItem();
		if (!li) return false;
		const sel = window.getSelection();
		// Reparenting the <li> collapses a live Range to the list boundary, which
		// leaves the caret sitting on the following line. The caret's text node
		// travels with the item, so remember the spot as node + offset and put
		// the caret back on it once the move is done.
		const anchor =
			sel && sel.rangeCount > 0
				? {
						node: sel.getRangeAt(0).startContainer,
						offset: sel.getRangeAt(0).startOffset,
					}
				: null;

		const moved = outdent ? outdentListItem(li) : indentListItem(li);

		if (!moved) {
			// Nothing changed, so leave the caret exactly where the writer put it.
			setStatus(
				outdent
					? "Already at the top level of this list"
					: "Nothing above to nest under — add an item first",
			);
			return true;
		}

		const restored =
			anchor && li.contains(anchor.node)
				? collapseCaretTo(anchor.node, anchor.offset)
				: false;
		if (!restored) placeCaretIn(li);

		// Some engines only repaint the caret on the next frame and drop it to the
		// line below in the meantime. Re-assert it then, but only if it actually
		// drifted out of the item — never fight a caret the writer has moved.
		if (anchor) {
			scheduleFrame(() => {
				const editor = editorRef.current;
				// Only correct a caret that is still ours: if the editor went away or
				// focus moved on, the selection now belongs to something else.
				if (!editor || !li.isConnected || document.activeElement !== editor)
					return;
				const current = window.getSelection();
				const node =
					current && current.rangeCount > 0 ? current.anchorNode : null;
				if (!node || !li.contains(node)) {
					if (collapseCaretTo(anchor.node, anchor.offset)) saveSelection();
				}
			});
		}

		li.scrollIntoView({ block: "nearest" });
		syncContent();
		saveSelection();
		setStatus(outdent ? "Item moved out one level" : "Item nested");
		return true;
	};

	const handleListTab = (e) => {
		if (!currentListItem()) return false;
		e.preventDefault();
		nestListItem(e.shiftKey);
		return true;
	};

	// Tab / Shift+Tab hops between cells; Tab in the last cell appends a row.
	const handleTableTab = (e) => {
		const table = currentTable();
		const cell = currentCell();
		if (!table || !cell) return false;
		e.preventDefault();
		const cells = Array.from(table.querySelectorAll("th,td"));
		const next = cells[cells.indexOf(cell) + (e.shiftKey ? -1 : 1)];
		if (next) {
			placeCaretIn(next);
		} else if (!e.shiftKey) {
			saveSelection();
			tableAddRow(true);
		}
		return true;
	};

	// ---- Footer actions -------------------------------------------------------------

	const clearEditor = () => {
		// Wiping the content takes every upload placeholder with it, so the
		// requests behind them have nowhere left to land: stop them and release
		// their previews rather than letting them run to completion unseen.
		uploadsRef.current.forEach((entry) => {
			entry.xhr.abort();
			URL.revokeObjectURL(entry.blobUrl);
		});
		uploadsRef.current.clear();
		if (editorRef.current) editorRef.current.innerHTML = "<p><br></p>";
		savedRangeRef.current = null;
		setBlockMenu(null);
		setMention(null);
		hoveredBlockRef.current = null;
		setBlockHandle(null);
		setBlockDrop(null);
		setStatus("Cleared");
	};

	const openPreview = () => {
		setPreviewHtml(editorRef.current ? editorRef.current.innerHTML : "");
		setShowPreview(true);
	};

	const copyHtml = () => {
		if (!navigator.clipboard) {
			setStatus("Clipboard is unavailable in this browser");
			return;
		}
		navigator.clipboard
			.writeText(previewHtml)
			.then(() => setStatusSafe("HTML copied to clipboard"))
			.catch(() =>
				setStatusSafe("Could not copy — clipboard permission denied"),
			);
	};

	// ---- Derived lists ----------------------------------------------------------------

	const fq = fileSearch.trim().toLowerCase();
	const visibleFiles = fileState.items.filter((item) => {
		const url = fileUrlOf(item);
		if (!url) return false;
		return !fq || fileNameOf(item).toLowerCase().indexOf(fq) !== -1;
	});

	const uq = userSearch.trim().toLowerCase();
	const visibleUsers = userState.items.filter((user) => {
		const name = (user.name || "") + " " + (user.username || "");
		return !uq || name.toLowerCase().indexOf(uq) !== -1;
	});

	return advancedTextEditor ? (
		<>
			{/* Chrome for the block handle. Scoped to the classes this component
          renders, so it can ship with the component instead of the global
          stylesheet. */}
			<style>{BLOCK_DND_CSS}</style>
			<div className="card shadow-sm mb-3">
				{/* Toolbar */}
				<div className="card-header p-2">
					<div
						className="d-flex flex-wrap align-items-center gap-1"
						role="toolbar"
						aria-label="Formatting toolbar"
					>
						<div
							className="btn-group btn-group-sm"
							role="group"
							aria-label="History"
						>
							<button
								type="button"
								className="btn btn-outline-secondary btn-sm"
								onClick={() => exec("undo")}
								title="Undo (Ctrl+Z)"
							>
								<i
									className="fa-solid fa-rotate-left align-middle"
									aria-hidden={true}
								/>
								<span className="visually-hidden">Undo</span>
							</button>
							<button
								type="button"
								className="btn btn-outline-secondary btn-sm"
								onClick={() => exec("redo")}
								title="Redo (Ctrl+Y)"
							>
								<i
									className="fa-solid fa-rotate-right align-middle"
									aria-hidden={true}
								/>
								<span className="visually-hidden">Redo</span>
							</button>
						</div>
						<span className="vr mx-1"></span>
						<select
							className="form-select form-select-sm w-auto"
							title="Paragraph format"
							aria-label="Paragraph format"
							defaultValue="p"
							onChange={(e) => exec("formatBlock", e.target.value)}
						>
							<option value="p">Paragraph</option>
							<option value="h1">Heading 1</option>
							<option value="h2">Heading 2</option>
							<option value="h3">Heading 3</option>
							<option value="h4">Heading 4</option>
							<option value="h5">Heading 5</option>
							<option value="h6">Heading 6</option>
							<option value="blockquote">Quote</option>
							<option value="pre">Code block</option>
						</select>
						<button
							type="button"
							className={
								"btn btn-outline-secondary btn-sm" + (mediaSel ? " active" : "")
							}
							onMouseDown={(e) => e.preventDefault()}
							onClick={openBlockClassModal}
							title={
								mediaSel
									? MEDIA_LABELS[mediaSel.kind] + " classes"
									: "Paragraph classes"
							}
						>
							<i className="fa-solid fa-tags align-middle" aria-hidden={true} />
							<span className="visually-hidden">
								{mediaSel
									? MEDIA_LABELS[mediaSel.kind] + " classes"
									: "Paragraph classes"}
							</span>
						</button>
						<span className="vr mx-1"></span>
						<div
							className="btn-group btn-group-sm"
							role="group"
							aria-label="Text style"
						>
							<button
								type="button"
								className={tbtn("bold")}
								aria-pressed={!!activeFormats.bold}
								onClick={() => exec("bold")}
								title="Bold"
							>
								<i
									className="fa-solid fa-bold align-middle"
									aria-hidden={true}
								/>
							</button>
							<button
								type="button"
								className={tbtn("italic")}
								aria-pressed={!!activeFormats.italic}
								onClick={() => exec("italic")}
								title="Italic"
							>
								<i
									className="fa-solid fa-italic align-middle"
									aria-hidden={true}
								/>
							</button>
							<button
								type="button"
								className={tbtn("underline")}
								aria-pressed={!!activeFormats.underline}
								onClick={() => exec("underline")}
								title="Underline"
							>
								<i
									className="fa-solid fa-underline align-middle"
									aria-hidden={true}
								/>
							</button>
							<button
								type="button"
								className={tbtn("strikeThrough")}
								aria-pressed={!!activeFormats.strikeThrough}
								onClick={() => exec("strikeThrough")}
								title="Strikethrough"
							>
								<i
									className="fa-solid fa-strikethrough align-middle"
									aria-hidden={true}
								/>
							</button>
							<button
								type="button"
								className={tbtn("inlineCode")}
								aria-pressed={!!activeFormats.inlineCode}
								onClick={toggleInlineCode}
								title="Inline code"
							>
								<i
									className="fa-solid fa-code align-middle"
									aria-hidden={true}
								/>
								<span className="visually-hidden">Inline code</span>
							</button>
						</div>
						<span className="vr mx-1"></span>
						<div
							className="btn-group btn-group-sm"
							role="group"
							aria-label="Lists"
						>
							<button
								type="button"
								className={tbtn("insertUnorderedList")}
								aria-pressed={!!activeFormats.insertUnorderedList}
								onClick={() => exec("insertUnorderedList")}
								title="Bulleted list"
							>
								<i
									className="fa-solid fa-list-ul align-middle"
									aria-hidden={true}
								/>
							</button>
							<button
								type="button"
								className={tbtn("insertOrderedList")}
								aria-pressed={!!activeFormats.insertOrderedList}
								onClick={() => exec("insertOrderedList")}
								title="Numbered list"
							>
								<i
									className="fa-solid fa-list-ol align-middle"
									aria-hidden={true}
								/>
							</button>
							{/* Nesting only means something inside a list, so these follow
                  the list state rather than a format toggle. */}
							<button
								type="button"
								className="btn btn-outline-secondary btn-sm"
								disabled={!inList}
								onMouseDown={(e) => e.preventDefault()}
								onClick={() => nestListItem(true)}
								title="Move item out one level (Shift+Tab)"
							>
								<i
									className="fa-solid fa-outdent align-middle"
									aria-hidden={true}
								/>
								<span className="visually-hidden">Outdent list item</span>
							</button>
							<button
								type="button"
								className="btn btn-outline-secondary btn-sm"
								disabled={!inList}
								onMouseDown={(e) => e.preventDefault()}
								onClick={() => nestListItem(false)}
								title="Nest item under the one above (Tab)"
							>
								<i
									className="fa-solid fa-indent align-middle"
									aria-hidden={true}
								/>
								<span className="visually-hidden">Indent list item</span>
							</button>
						</div>
						<span className="vr mx-1"></span>
						<div
							className="btn-group btn-group-sm"
							role="group"
							aria-label="Alignment"
						>
							<button
								type="button"
								className={tbtn("justifyLeft")}
								aria-pressed={!!activeFormats.justifyLeft}
								onClick={() => exec("justifyLeft")}
								title="Align left"
							>
								<i
									className="fa-solid fa-align-left align-middle"
									aria-hidden={true}
								/>
							</button>
							<button
								type="button"
								className={tbtn("justifyCenter")}
								aria-pressed={!!activeFormats.justifyCenter}
								onClick={() => exec("justifyCenter")}
								title="Align center"
							>
								<i
									className="fa-solid fa-align-center align-middle"
									aria-hidden={true}
								/>
							</button>
							<button
								type="button"
								className={tbtn("justifyRight")}
								aria-pressed={!!activeFormats.justifyRight}
								onClick={() => exec("justifyRight")}
								title="Align right"
							>
								<i
									className="fa-solid fa-align-right align-middle"
									aria-hidden={true}
								/>
							</button>
						</div>
						<span className="vr mx-1"></span>
						<button
							type="button"
							className={tbtn("link")}
							aria-pressed={!!activeFormats.link}
							onClick={openLinkModal}
							title={activeFormats.link ? "Edit link" : "Insert link"}
						>
							<i className="fa-solid fa-link align-middle" aria-hidden={true} />
							<span className="visually-hidden">
								{activeFormats.link ? "Edit link" : "Insert link"}
							</span>
						</button>
						<button
							type="button"
							className="btn btn-outline-secondary btn-sm"
							onClick={openTableModal}
							title="Insert table"
						>
							<i
								className="fa-solid fa-table align-middle"
								aria-hidden={true}
							/>
							<span className="visually-hidden">Insert table</span>
						</button>
						<button
							type="button"
							className="btn btn-outline-secondary btn-sm "
							onClick={() => exec("removeFormat")}
							title="Clear formatting"
						>
							<i
								className="fa-solid fa-eraser align-middle"
								aria-hidden={true}
							/>
							<span className="visually-hidden">Clear formatting</span>
						</button>
						<span className="vr mx-1"></span>
						<button
							type="button"
							className="btn btn-dark btn-sm"
							onClick={() => {
								saveSelection();
								fileInputRef.current && fileInputRef.current.click();
							}}
							title="Upload from device"
						>
							<i
								className="fa-solid fa-upload align-middle me-1"
								aria-hidden={true}
							/>
							Upload
						</button>
						<button
							type="button"
							className="btn btn-secondary btn-sm"
							onClick={openFileManager}
							title="Insert from file manager"
						>
							<i
								className="fa-solid fa-folder-open align-middle me-1"
								aria-hidden={true}
							/>
							Files
						</button>
						<button
							type="button"
							className="btn btn-secondary btn-sm"
							onClick={openUsers}
							title="Embed a user"
						>
							<i
								className="fa-solid fa-users align-middle me-1"
								aria-hidden={true}
							/>
							Users
						</button>
						<button
							type="button"
							className="btn btn-secondary btn-sm"
							onClick={openSnippet}
							title="Insert a live code snippet"
						>
							<i
								className="fa-solid fa-code align-middle me-1"
								aria-hidden={true}
							/>
							Snippet
						</button>
						<input
							ref={fileInputRef}
							type="file"
							className="d-none"
							multiple
							onChange={onPickFiles}
						/>
					</div>
				</div>
				{/* Editor surface */}
				<div
					className="card-body p-0 position-relative"
					ref={wrapperRef}
					onMouseLeave={() => {
						hideBlockHandle();
						setLinkTip(null);
					}}
				>
					<div
						ref={editorRef}
						id={id}
						className="editor-surface p-4"
						contentEditable
						suppressContentEditableWarning
						role="textbox"
						aria-multiline="true"
						aria-label="Rich text editor"
						aria-required={isRequired || undefined}
						spellCheck
						onClick={handleEditorClick}
						onMouseMove={onEditorMouseMove}
						onKeyDown={handleKeyDown}
						onKeyUp={(e) => {
							// Wrap/unwrap hashtags as the user types. The token under the
							// caret is skipped, so this is safe to run on every keyup.
							if (!e.nativeEvent.isComposing) {
								highlightHashtags();
								// Navigation keys are handled by keydown; anything else may
								// have changed the "@query" token under the caret.
								if (
									!["ArrowDown", "ArrowUp", "Enter", "Tab", "Escape"].includes(
										e.key,
									)
								)
									detectMention();
							}
							saveSelection();
							detectTable();
							trackBlockHandleFromCaret();
						}}
						onMouseUp={() => {
							// Clicking away from a half-typed tag completes it.
							highlightHashtags();
							detectMention();
							saveSelection();
							detectTable();
						}}
						onPaste={handlePaste}
					/>

					{/* Hidden form field: mirrors the editor HTML so a plain
              `new FormData(form)` submit picks it up under `name`.
              Kept focusable (not display:none) so native `required`
              validation can still fire; focusing it forwards to the editor. */}
					{name && (
						<>
							<textarea
								ref={hiddenFieldRef}
								name={name}
								defaultValue={startingHtml}
								required={isRequired}
								maxLength={charactersLimit}
								aria-hidden="true"
								tabIndex={-1}
								className="position-absolute opacity-0 pe-none"
								style={{ height: 1, width: 1, bottom: 0, left: 0 }}
								onFocus={() => editorRef.current && editorRef.current.focus()}
								onChange={() => {}}
							/>
							{/* JSON arrays kept in sync, so FormData also carries the
                  embedded users, the hashtags and the embedded file ids as
                  separate fields. Seeded from `defaultValue` so an edit form
                  submitted untouched still posts what the draft already had,
                  then written straight to the DOM on every sync. */}
							<input ref={usersFieldRef} type="hidden" name={name + "_users"} />
							<input
								ref={hashtagsFieldRef}
								type="hidden"
								name={name + "_hashtags"}
							/>
							<input ref={filesFieldRef} type="hidden" name={name + "_files"} />
						</>
					)}
					{/* Block handle: lives next to the contentEditable, never inside it,
              so dragging a block only relocates the element already in the
              content — no wrapper markup is added. */}
					{blockHandle && (
						<div
							className="editor-block-handle"
							style={{ top: blockHandle.top }}
							role="group"
							aria-label="Move block"
						>
							<button
								type="button"
								className="editor-block-btn"
								title="Move block up"
								disabled={blockHandle.first}
								onMouseDown={(e) => e.preventDefault()}
								onClick={() => moveHoveredBlock(-1)}
							>
								<i className="fa-solid fa-chevron-up" aria-hidden={true} />
								<span className="visually-hidden">Move block up</span>
							</button>
							<button
								type="button"
								className="editor-block-btn editor-block-grip"
								title="Drag to move this block"
								aria-label="Drag to move this block, or use the arrow keys"
								onMouseDown={(e) => e.preventDefault()}
								onPointerDown={startBlockDrag}
								onKeyDown={(e) => {
									if (e.key === "ArrowUp") {
										e.preventDefault();
										moveHoveredBlock(-1);
									} else if (e.key === "ArrowDown") {
										e.preventDefault();
										moveHoveredBlock(1);
									} else if (e.key === "Escape") {
										endBlockDrag(false);
									}
								}}
							>
								<i className="fa-solid fa-grip-vertical" aria-hidden={true} />
							</button>
							<button
								type="button"
								className="editor-block-btn"
								title="Move block down"
								disabled={blockHandle.last}
								onMouseDown={(e) => e.preventDefault()}
								onClick={() => moveHoveredBlock(1)}
							>
								<i className="fa-solid fa-chevron-down" aria-hidden={true} />
								<span className="visually-hidden">Move block down</span>
							</button>
						</div>
					)}
					{/* Where the dragged block will land */}
					{blockDrop && (
						<div
							className="editor-block-drop"
							style={{ top: blockDrop.top }}
							aria-hidden="true"
						/>
					)}
					{/* @mention autocomplete dropdown */}
					{mention && (
						<div
							className="dropdown-menu show shadow block-menu mention-menu"
							style={{ top: mention.top, left: Math.max(8, mention.left) }}
							role="listbox"
							aria-label="Mention a user"
						>
							{userState.loading && (
								<div className="dropdown-item-text small text-body-secondary">
									<span
										className="spinner-border spinner-border-sm me-2"
										aria-hidden="true"
									></span>
									Loading users…
								</div>
							)}
							{!userState.loading && userState.error && (
								<div className="dropdown-item-text small text-danger">
									{userState.error}
								</div>
							)}
							{!userState.loading &&
								!userState.error &&
								mentionMatches.length === 0 && (
									<div className="dropdown-item-text small text-body-secondary">
										{'No users match "@' + mention.query + '"'}
									</div>
								)}
							{mentionMatches.map((u, i) => {
								const avatar = userAvatarOf(u);
								return (
									<button
										key={u._id || i}
										type="button"
										role="option"
										aria-selected={i === mentionIndex}
										className={
											"dropdown-item" + (i === mentionIndex ? " active" : "")
										}
										onMouseDown={(ev) => ev.preventDefault()}
										onMouseEnter={() => setMentionIndex(i)}
										onClick={() => applyMention(u)}
									>
										{avatar ? (
											<img
												src={avatar || "/placeholder.svg"}
												alt=""
												width="24"
												height="24"
												className="rounded-circle"
												crossOrigin="anonymous"
											/>
										) : (
											<i
												className="fa-solid fa-user-circle align-middle fs-5"
												aria-hidden={true}
											/>
										)}
										<span className="text-truncate">
											{u.name || u.username}
										</span>
										{u.username && (
											<small
												className={
													"ms-auto " +
													(i === mentionIndex ? "" : "text-body-secondary")
												}
											>
												@{u.username}
											</small>
										)}
									</button>
								);
							})}
						</div>
					)}
					{/* Block-type menu (appears after pressing Enter twice) */}
					{blockMenu && (
						<div
							className="dropdown-menu show shadow block-menu"
							style={{
								top: blockMenu.top,
								left: Math.max(8, blockMenu.left),
							}}
							role="menu"
						>
							<h6 className="dropdown-header">Turn new line into...</h6>
							{BLOCK_MENU_ITEMS.map((item) => (
								<button
									key={item.tag}
									type="button"
									className="dropdown-item"
									role="menuitem"
									onMouseDown={(e) => e.preventDefault()}
									onClick={() => applyBlockChoice(item.tag)}
								>
									<i
										className={"fa-solid align-middle " + item.icon}
										aria-hidden={true}
									/>
									<span>{item.label}</span>
									{item.hint && (
										<span className="badge text-bg-secondary ms-auto">
											{item.hint}
										</span>
									)}
								</button>
							))}
						</div>
					)}
					{/* Floating table toolbar: visible only while the caret sits
                inside a table, so rows, columns and classes can be changed
                after the table was inserted. */}
					{mediaSel && (
						<div
							className="editor-media-outline"
							style={{
								top: mediaSel.top,
								left: mediaSel.left,
								width: mediaSel.width,
								height: mediaSel.height,
							}}
							aria-hidden="true"
						>
							<span className="editor-media-outline-label">
								<i className="fa-solid fa-tags me-1" aria-hidden={true} />
								{MEDIA_LABELS[mediaSel.kind]}
							</span>
						</div>
					)}
					{linkTip && (
						<div
							className="editor-link-tip shadow-sm"
							style={{ top: linkTip.top, left: linkTip.left }}
							aria-hidden="true"
						>
							<i className="fa-solid fa-link me-1" aria-hidden={true} />
							{linkTip.href}
						</div>
					)}
					{tableBar && (
						<div
							className="table-bar shadow-sm"
							style={{ top: tableBar.top, left: tableBar.left }}
							role="toolbar"
							aria-label="Table actions"
							onMouseDown={(e) => e.preventDefault()}
						>
							<div className="btn-group btn-group-sm" role="group">
								<button
									type="button"
									className="btn btn-light"
									onClick={() => tableAddRow(true)}
									title="Insert row below"
								>
									<i
										className="fa-solid fa-arrow-down align-middle"
										aria-hidden={true}
									/>
									<span className="visually-hidden">Insert row below</span>
								</button>
								<button
									type="button"
									className="btn btn-light"
									onClick={() => tableAddRow(false)}
									title="Insert row above"
								>
									<i
										className="fa-solid fa-arrow-up align-middle"
										aria-hidden={true}
									/>
									<span className="visually-hidden">Insert row above</span>
								</button>
								<button
									type="button"
									className="btn btn-light"
									onClick={tableDeleteRow}
									title="Delete row"
								>
									<i
										className="fa-solid fa-delete-left align-middle"
										aria-hidden={true}
									/>
									<span className="visually-hidden">Delete row</span>
								</button>
							</div>
							<div className="btn-group btn-group-sm" role="group">
								<button
									type="button"
									className="btn btn-light"
									onClick={() => tableAddColumn(true)}
									title="Insert column right"
								>
									<i
										className="fa-solid fa-arrow-right align-middle"
										aria-hidden={true}
									/>
									<span className="visually-hidden">Insert column right</span>
								</button>
								<button
									type="button"
									className="btn btn-light"
									onClick={() => tableAddColumn(false)}
									title="Insert column left"
								>
									<i
										className="fa-solid fa-arrow-left align-middle"
										aria-hidden={true}
									/>
									<span className="visually-hidden">Insert column left</span>
								</button>
								<button
									type="button"
									className="btn btn-light"
									onClick={tableDeleteColumn}
									title="Delete column"
								>
									<i
										className="fa-solid fa-table-columns align-middle"
										aria-hidden={true}
									/>
									<span className="visually-hidden">Delete column</span>
								</button>
							</div>
							<div className="btn-group btn-group-sm" role="group">
								<button
									type="button"
									className="btn btn-light"
									onClick={openTableEditor}
									title="Table settings (class, rows, columns)"
								>
									<i
										className="fa-solid fa-sliders align-middle"
										aria-hidden={true}
									/>
									<span className="visually-hidden">Table settings</span>
								</button>
								<button
									type="button"
									className="btn btn-light text-danger"
									onClick={deleteTable}
									title="Delete table"
								>
									<i
										className="fa-solid fa-trash align-middle"
										aria-hidden={true}
									/>
									<span className="visually-hidden">Delete table</span>
								</button>
							</div>
						</div>
					)}
				</div>
				<div className="card-footer d-flex justify-content-between align-items-center flex-wrap gap-2">
					<div className="d-flex align-items-center flex-wrap gap-2">
						<small>{status}</small>
						<div className="vr" />
						<small
							className={overCharacterLimit ? "text-danger fw-semibold" : ""}
						>
							{characterCountLabel}
							{overCharacterLimit && (
								<span className="visually-hidden">
									{" "}
									— over the allowed limit
								</span>
							)}
						</small>
					</div>
					<div className="d-flex gap-2">
						<button
							type="button"
							className="btn btn-secondary btn-sm"
							onClick={clearEditor}
						>
							Clear
						</button>
						<button
							type="button"
							className="btn btn-secondary btn-sm"
							onClick={openPreview}
						>
							<i
								className="fa-solid fa-eye align-middle me-1"
								aria-hidden={true}
							/>
							Preview HTML
						</button>
					</div>
				</div>
			</div>
			{/* File Manager modal */}
			{showFiles && (
				<BootstrapModal
					title="File Manager"
					icon="folder-open"
					size="modal-xl"
					onClose={() => setShowFiles(false)}
				>
					<div className="modal-body">
						<div className="input-group input-group-sm mb-3">
							<span className="input-group-text">
								<i
									className="fa-solid fa-magnifying-glass align-middle"
									aria-hidden={true}
								/>
							</span>
							<input
								type="text"
								className="form-control"
								placeholder="Filter loaded files by name..."
								value={fileSearch}
								onChange={(e) => setFileSearch(e.target.value)}
							/>
						</div>
						{fileState.loading && <ModalSpinner label="Loading files..." />}
						{fileState.error && (
							<div className="alert alert-danger" role="alert">
								{fileState.error}
							</div>
						)}
						{!fileState.loading && !fileState.error && (
							<div className="row g-3">
								{visibleFiles.length === 0 && (
									<div className="col-12 text-center text-body-secondary py-4">
										No matching files on this page.
									</div>
								)}
								{visibleFiles.map((item, i) => {
									const url = fileUrlOf(item);
									const name = fileNameOf(item);
									const kind = guessKind(url);
									const selectedIdx = fileSelection.findIndex(
										(f) => f.url === url,
									);
									const isSelected = selectedIdx !== -1;
									return (
										<div
											className="col-6 col-md-4 col-lg-3"
											key={item._id || i}
										>
											<div
												className={
													"card file-card h-100 shadow-sm position-relative" +
													(isSelected ? " border-primary border-2" : "")
												}
												role="checkbox"
												aria-checked={isSelected}
												aria-label={"Select " + name}
												tabIndex={0}
												onClick={() => toggleFileSelection(item)}
												onKeyDown={(e) => {
													if (e.key === "Enter" || e.key === " ") {
														e.preventDefault();
														toggleFileSelection(item);
													}
												}}
											>
												{isSelected && (
													<span className="badge text-bg-primary position-absolute top-0 end-0 m-2 z-1">
														<i
															className="fa-solid fa-check align-middle me-1"
															aria-hidden={true}
														/>
														{selectedIdx + 1}
													</span>
												)}
												{kind === "image" ? (
													<img
														src={url || "/placeholder.svg"}
														alt={name}
														className="file-thumb"
														loading="lazy"
														crossOrigin="anonymous"
													/>
												) : (
													<div className="file-thumb d-flex align-items-center justify-content-center bg-body-tertiary">
														<i
															className={
																"fa fs-1 text-body-secondary " +
																(kind === "video"
																	? "fa-film"
																	: kind === "audio"
																		? "fa-music"
																		: "fa-file")
															}
															aria-hidden="true"
														/>
													</div>
												)}
												<div className="card-body p-2">
													<p className="small text-truncate mb-0" title={name}>
														{name}
													</p>
												</div>
											</div>
										</div>
									);
								})}
							</div>
						)}
					</div>
					<div className="modal-footer justify-content-between">
						<Pagination
							page={fileState.page}
							totalPages={fileState.totalPages}
							onPage={loadFiles}
							label="File pages"
						/>
						<div className="d-flex align-items-center gap-2">
							{fileSelection.length > 1 &&
								fileSelection.every((f) => f.kind === "image") && (
									<select
										className="form-select form-select-sm w-auto"
										aria-label="Image layout"
										value={imageLayout}
										onChange={(e) => setImageLayout(e.target.value)}
									>
										<option value="stacked">One below the other</option>
										<option value="gallery">Gallery grid</option>
										<option value="carousel">Carousel</option>
									</select>
								)}
							<button
								type="button"
								className="btn btn-primary btn-sm"
								disabled={fileSelection.length === 0}
								onClick={insertSelectedFiles}
							>
								Insert
								{fileSelection.length > 0
									? " (" + fileSelection.length + ")"
									: ""}
							</button>
							<button
								type="button"
								className="btn btn-secondary btn-sm"
								onClick={() => setShowFiles(false)}
							>
								Close
							</button>
						</div>
					</div>
				</BootstrapModal>
			)}
			{/* Users modal */}
			{showUsers && (
				<BootstrapModal
					title="Embed a User"
					icon="users"
					size="modal-lg"
					onClose={() => setShowUsers(false)}
				>
					<div className="modal-body">
						<div className="input-group input-group-sm mb-3">
							<span className="input-group-text">
								<i
									className="fa-solid fa-magnifying-glass align-middle"
									aria-hidden={true}
								/>
							</span>
							<input
								type="text"
								className="form-control"
								placeholder="Filter loaded users by name or username..."
								value={userSearch}
								onChange={(e) => setUserSearch(e.target.value)}
							/>
						</div>

						{userState.loading && <ModalSpinner label="Loading users..." />}
						{userState.error && (
							<div className="alert alert-danger" role="alert">
								{userState.error}
							</div>
						)}

						{!userState.loading && !userState.error && (
							<div className="list-group">
								{visibleUsers.length === 0 && (
									<div className="text-center text-body-secondary py-4">
										No matching users on this page.
									</div>
								)}
								{visibleUsers.map((user, i) => {
									const name = user.name || user.username || "Unknown";
									const username = user.username || "";
									const avatar = userAvatarOf(user);
									return (
										<button
											key={user._id || i}
											type="button"
											className="list-group-item list-group-item-action d-flex align-items-center"
											onClick={() => {
												embedUser(user);
												setShowUsers(false);
												setStatus("Embedded @" + (username || name));
											}}
										>
											{avatar ? (
												<img
													src={avatar || "/placeholder.svg"}
													alt=""
													className="rounded-circle me-3"
													width={40}
													height={40}
													style={{ objectFit: "cover" }}
													crossOrigin="anonymous"
												/>
											) : (
												<span
													className="d-inline-flex align-items-center justify-content-center rounded-circle bg-secondary-subtle me-3"
													style={{ width: 40, height: 40 }}
												>
													<i
														className="fa-solid fa-user align-middle"
														aria-hidden={true}
													/>
												</span>
											)}
											<span className="text-start">
												<span className="d-block fw-semibold">{name}</span>
												{username && (
													<small className="text-body-secondary">
														@{username}
													</small>
												)}
											</span>
										</button>
									);
								})}
							</div>
						)}
					</div>
					<div className="modal-footer justify-content-between">
						<Pagination
							page={userState.page}
							totalPages={userState.totalPages}
							onPage={loadUsers}
							label="User pages"
						/>
						<button
							type="button"
							className="btn btn-secondary btn-sm"
							onClick={() => setShowUsers(false)}
						>
							Close
						</button>
					</div>
				</BootstrapModal>
			)}
			{/* Link modal */}
			{showLink && (
				<BootstrapModal
					title={editingLinkRef.current ? "Edit Link" : "Insert Link"}
					icon="link"
					onClose={closeLinkModal}
				>
					<div className="modal-body">
						<div className="mb-3">
							<label htmlFor="linkTextInput" className="form-label">
								Text
							</label>
							<input
								id="linkTextInput"
								type="text"
								className="form-control"
								placeholder="Link text"
								value={linkText}
								onChange={(e) => setLinkText(e.target.value)}
							/>
						</div>
						<div className="mb-3">
							<label htmlFor="linkUrlInput" className="form-label">
								URL
							</label>
							<input
								id="linkUrlInput"
								type="url"
								className="form-control"
								placeholder="https://example.com"
								value={linkUrl}
								onChange={(e) => setLinkUrl(e.target.value)}
							/>
						</div>
						<div className="mb-3">
							<label htmlFor="linkTargetSelect" className="form-label">
								Open in
							</label>
							<select
								id="linkTargetSelect"
								className="form-select"
								value={linkTarget}
								onChange={(e) => changeLinkTarget(e.target.value)}
							>
								<option value="_blank">New tab (_blank)</option>
								<option value="_self">Same tab (_self)</option>
								<option value="_parent">Parent frame (_parent)</option>
								<option value="_top">Top frame (_top)</option>
							</select>
						</div>
						<div className="mb-3">
							<label htmlFor="linkRelInput" className="form-label">
								Rel
							</label>
							<input
								id="linkRelInput"
								type="text"
								className="form-control font-monospace"
								placeholder="noopener noreferrer"
								value={linkRel}
								onChange={(e) => setLinkRel(e.target.value)}
								aria-describedby="linkRelHelp"
							/>
							<p id="linkRelHelp" className="form-text">
								Space-separated — e.g. <code>nofollow</code>,{" "}
								<code>sponsored</code>, <code>ugc</code>. Leave empty for none.
							</p>
						</div>
						<div className="mb-3">
							<label htmlFor="linkClassInput" className="form-label">
								Classes
							</label>
							<input
								id="linkClassInput"
								type="text"
								className="form-control font-monospace"
								placeholder="link-primary fw-semibold"
								value={linkClass}
								onChange={(e) => setLinkClass(e.target.value)}
								aria-describedby="linkClassHelp"
							/>
							<p id="linkClassHelp" className="form-text">
								Written straight to the {"<a>"} element.
							</p>
						</div>
					</div>
					<div className="modal-footer">
						{editingLinkRef.current && (
							<button
								type="button"
								className="btn btn-outline-danger btn-sm me-auto"
								onClick={removeLink}
							>
								Remove link
							</button>
						)}
						<button
							type="button"
							className="btn btn-secondary btn-sm"
							onClick={closeLinkModal}
						>
							Cancel
						</button>
						<button
							type="button"
							className="btn btn-primary btn-sm"
							onClick={insertLink}
						>
							{editingLinkRef.current ? "Update" : "Insert"}
						</button>
					</div>
				</BootstrapModal>
			)}
			{/* Block classes modal: edits the class attribute of the paragraph
              (or heading, quote, list item…) holding the caret */}
			{blockClassModal && (
				<BootstrapModal
					title={
						blockClassModal.kind === "block"
							? "Paragraph Classes"
							: MEDIA_LABELS[blockClassModal.kind] + " Classes"
					}
					icon="tags"
					onClose={closeBlockClassModal}
				>
					<div className="modal-body">
						{blockClassModal.tag && (
							<div className={blockClassModal.mediaTag ? "mb-3" : undefined}>
								<label htmlFor="blockClassInput" className="form-label">
									{blockClassModal.kind === "block"
										? "Classes for <" + blockClassModal.tag + ">"
										: blockClassModal.kind === "gallery" ||
											  blockClassModal.kind === "carousel"
											? MEDIA_LABELS[blockClassModal.kind] +
												" classes (<" +
												blockClassModal.tag +
												">)"
											: "Wrapper classes (<" + blockClassModal.tag + ">)"}
								</label>
								<input
									id="blockClassInput"
									type="text"
									className="form-control font-monospace"
									placeholder={
										blockClassModal.kind === "block"
											? "lead text-center"
											: blockClassModal.kind === "carousel"
												? "carousel-fade shadow"
												: "text-center shadow-sm"
									}
									value={blockClassModal.value}
									onChange={(e) =>
										setBlockClassModal((m) => ({ ...m, value: e.target.value }))
									}
									onKeyDown={(e) => {
										if (
											e.key === "Enter" &&
											!e.nativeEvent.isComposing &&
											e.keyCode !== 229
										) {
											e.preventDefault();
											applyBlockClass();
										}
									}}
									aria-describedby="blockClassHelp"
									autoFocus
								/>
								<p id="blockClassHelp" className="form-text">
									Space-separated. Leave empty to remove{" "}
									{blockClassModal.keep.length ? "your extra" : "all"} classes.
									{blockClassModal.keep.length > 0 && (
										<>
											{" "}
											Always kept: <code>{blockClassModal.keep.join(" ")}</code>
											.
										</>
									)}
								</p>
							</div>
						)}
						{blockClassModal.mediaTag && (
							<div>
								<label htmlFor="mediaClassInput" className="form-label">
									{MEDIA_LABELS[blockClassModal.kind]} classes (
									{"<" + blockClassModal.mediaTag + ">"})
								</label>
								<input
									id="mediaClassInput"
									type="text"
									className="form-control font-monospace"
									placeholder={
										blockClassModal.kind === "image"
											? "img-fluid rounded-circle"
											: "w-100 rounded"
									}
									value={blockClassModal.mediaValue}
									onChange={(e) =>
										setBlockClassModal((m) => ({
											...m,
											mediaValue: e.target.value,
										}))
									}
									onKeyDown={(e) => {
										if (
											e.key === "Enter" &&
											!e.nativeEvent.isComposing &&
											e.keyCode !== 229
										) {
											e.preventDefault();
											applyBlockClass();
										}
									}}
									aria-describedby="mediaClassHelp"
									autoFocus={!blockClassModal.tag}
								/>
								<p id="mediaClassHelp" className="form-text">
									Written straight to the {"<" + blockClassModal.mediaTag + ">"}{" "}
									element. Leave empty to remove all classes.
								</p>
							</div>
						)}
					</div>
					<div className="modal-footer">
						<button
							type="button"
							className="btn btn-secondary btn-sm"
							onClick={closeBlockClassModal}
						>
							Cancel
						</button>
						<button
							type="button"
							className="btn btn-primary btn-sm"
							onClick={applyBlockClass}
						>
							Apply
						</button>
					</div>
				</BootstrapModal>
			)}
			{/* Table modal: same dialog for inserting and for editing an
              existing table (rows, columns, class, caption, responsive wrap) */}
			{tableModal && (
				<BootstrapModal
					title={
						tableModal.mode === "insert" ? "Insert Table" : "Table Settings"
					}
					icon="table"
					onClose={() => setTableModal(null)}
				>
					<div className="modal-body">
						<div className="row g-3">
							<div className="col-6">
								<label htmlFor="tableRows" className="form-label">
									Body rows
								</label>
								<input
									id="tableRows"
									type="number"
									min={1}
									max={50}
									className="form-control"
									value={tableModal.rows}
									onChange={(e) =>
										setTableModal((t) => ({ ...t, rows: e.target.value }))
									}
								/>
							</div>
							<div className="col-6">
								<label htmlFor="tableCols" className="form-label">
									Columns
								</label>
								<input
									id="tableCols"
									type="number"
									min={1}
									max={20}
									className="form-control"
									value={tableModal.cols}
									onChange={(e) =>
										setTableModal((t) => ({ ...t, cols: e.target.value }))
									}
								/>
							</div>
						</div>
						<div className="mb-3 mt-3">
							<label htmlFor="tableClass" className="form-label">
								Table class
							</label>
							<input
								id="tableClass"
								type="text"
								className="form-control font-monospace"
								placeholder={DEFAULT_TABLE_CLASS}
								value={tableModal.className}
								onChange={(e) =>
									setTableModal((t) => ({
										...t,
										className: e.target.value,
									}))
								}
							/>
							<p className="form-text">
								Written straight to the {"<table>"} element — e.g.{" "}
								<code>table table-striped table-hover table-sm</code>.
							</p>
						</div>
						<div className="mb-3">
							<label htmlFor="tableCaption" className="form-label">
								Caption <span className="text-body-secondary">(optional)</span>
							</label>
							<input
								id="tableCaption"
								type="text"
								className="form-control"
								value={tableModal.caption}
								onChange={(e) =>
									setTableModal((t) => ({ ...t, caption: e.target.value }))
								}
							/>
						</div>
						<div className="form-check">
							<input
								id="tableHeader"
								className="form-check-input"
								type="checkbox"
								checked={tableModal.header}
								onChange={(e) =>
									setTableModal((t) => ({ ...t, header: e.target.checked }))
								}
							/>
							<label className="form-check-label" htmlFor="tableHeader">
								Header row {"(<thead> with <th> cells)"}
							</label>
						</div>
						<div className="form-check">
							<input
								id="tableResponsive"
								className="form-check-input"
								type="checkbox"
								checked={tableModal.responsive}
								onChange={(e) =>
									setTableModal((t) => ({
										...t,
										responsive: e.target.checked,
									}))
								}
							/>
							<label className="form-check-label" htmlFor="tableResponsive">
								Wrap in <code>.table-responsive</code> (scrolls on small
								screens)
							</label>
						</div>
						{tableModal.mode === "edit" && (
							<p className="small text-body-secondary mb-0 mt-3">
								Lowering the counts removes cells from the end of the table,
								content included.
							</p>
						)}
					</div>
					<div className="modal-footer">
						<button
							type="button"
							className="btn btn-secondary btn-sm"
							onClick={() => setTableModal(null)}
						>
							Cancel
						</button>
						<button
							type="button"
							className="btn btn-primary btn-sm"
							onClick={applyTableModal}
						>
							<i
								className="fa-solid fa-table align-middle me-1"
								aria-hidden={true}
							/>
							{tableModal.mode === "insert" ? "Insert table" : "Apply"}
						</button>
					</div>
				</BootstrapModal>
			)}
			{/* Preview modal */}
			{showPreview && (
				<BootstrapModal
					title="HTML Output"
					icon="code"
					size="modal-lg"
					onClose={() => setShowPreview(false)}
				>
					<div className="modal-body">
						<pre className="bg-body-tertiary p-3 rounded border preview-code">
							<code>{previewHtml}</code>
						</pre>
					</div>
					<div className="modal-footer">
						<button
							type="button"
							className="btn btn-outline-secondary btn-sm"
							onClick={copyHtml}
						>
							<i
								className="fa-solid fa-clipboard align-middle me-1"
								aria-hidden={true}
							/>
							Copy
						</button>
						<button
							type="button"
							className="btn btn-secondary btn-sm"
							onClick={() => setShowPreview(false)}
						>
							Close
						</button>
					</div>
				</BootstrapModal>
			)}
			{/* Code Snippet modal */}
			{showSnippet && (
				<BootstrapModal
					title="Insert Code Snippet"
					icon="bi-braces"
					size="modal-lg"
					onClose={() => setShowSnippet(false)}
				>
					<div className="modal-body">
						<p className="small mb-3">
							The snippet renders inside a sandboxed iframe: its HTML, CSS and
							JavaScript only affect the iframe content, never the rest of the
							page.
						</p>
						<div className="mb-3">
							<label
								htmlFor="snippet-html"
								className="form-label small fw-semibold"
							>
								HTML
							</label>
							<textarea
								id="snippet-html"
								className="form-control font-monospace"
								rows={4}
								spellCheck={false}
								placeholder="<h1>Hello world</h1>"
								value={snippet.html}
								onChange={(e) =>
									setSnippet((s) => ({ ...s, html: e.target.value }))
								}
							/>
						</div>
						<div className="mb-3">
							<label
								htmlFor="snippet-css"
								className="form-label small fw-semibold"
							>
								CSS
							</label>
							<textarea
								id="snippet-css"
								className="form-control font-monospace"
								rows={4}
								spellCheck={false}
								placeholder={"h1 { color: rebeccapurple; }"}
								value={snippet.css}
								onChange={(e) =>
									setSnippet((s) => ({ ...s, css: e.target.value }))
								}
							/>
						</div>
						<div className="mb-3">
							<label
								htmlFor="snippet-js"
								className="form-label small fw-semibold"
							>
								JavaScript
							</label>
							<textarea
								id="snippet-js"
								className="form-control font-monospace"
								rows={4}
								spellCheck={false}
								placeholder={
									'document.querySelector("h1").textContent = "Hi from JS"'
								}
								value={snippet.js}
								onChange={(e) =>
									setSnippet((s) => ({ ...s, js: e.target.value }))
								}
							/>
						</div>

						<hr className="my-3" />
						<p className="small fw-semibold mb-2">
							<i
								className="fa-solid fa-globe align-middle me-1"
								aria-hidden={true}
							/>
							External resources
							<span className="ms-1 fw-normal">(optional)</span>
						</p>
						<div className="mb-3">
							<label
								htmlFor="snippet-head"
								className="form-label small fw-semibold"
							>
								{"Extra <head> content"}
							</label>
							<textarea
								id="snippet-head"
								className="form-control font-monospace"
								rows={3}
								spellCheck={false}
								placeholder={
									'<meta name="viewport" content="width=device-width, initial-scale=1">\n<link rel="preconnect" href="https://fonts.googleapis.com">'
								}
								value={snippet.head}
								onChange={(e) =>
									setSnippet((s) => ({ ...s, head: e.target.value }))
								}
							/>
							<div className="form-text">
								Raw HTML placed inside the iframe&apos;s {"<head>"} (meta tags,
								fonts, inline styles...).
							</div>
						</div>
						<div className="row g-3 mb-0">
							<div className="col-12 col-md-6">
								<label
									htmlFor="snippet-css-urls"
									className="form-label small fw-semibold"
								>
									External stylesheets
								</label>
								<textarea
									id="snippet-css-urls"
									className="form-control font-monospace"
									rows={3}
									spellCheck={false}
									placeholder={
										"https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css"
									}
									value={snippet.cssUrls}
									onChange={(e) =>
										setSnippet((s) => ({ ...s, cssUrls: e.target.value }))
									}
								/>
								<div className="form-text">
									One URL per line, added as {'<link rel="stylesheet">'}.
								</div>
							</div>
							<div className="col-12 col-md-6">
								<label
									htmlFor="snippet-js-urls"
									className="form-label small fw-semibold"
								>
									External scripts
								</label>
								<textarea
									id="snippet-js-urls"
									className="form-control font-monospace"
									rows={3}
									spellCheck={false}
									placeholder={"https://cdn.jsdelivr.net/npm/chart.js"}
									value={snippet.jsUrls}
									onChange={(e) =>
										setSnippet((s) => ({ ...s, jsUrls: e.target.value }))
									}
								/>
								<div className="form-text">
									One URL per line, loaded before your JavaScript runs.
								</div>
							</div>
						</div>
					</div>
					<div className="modal-footer">
						<button
							type="button"
							className="btn btn-secondary btn-sm"
							onClick={() => setShowSnippet(false)}
						>
							Cancel
						</button>
						<button
							type="button"
							className="btn btn-primary btn-sm"
							disabled={
								!snippet.html.trim() &&
								!snippet.css.trim() &&
								!snippet.js.trim() &&
								!snippet.cssUrls.trim() &&
								!snippet.jsUrls.trim()
							}
							onClick={insertSnippet}
						>
							<i className="bi bi-braces me-1" aria-hidden={true} />
							Insert snippet
						</button>
					</div>
				</BootstrapModal>
			)}
		</>
	) : (
		<div className="mb-3">
			<textarea
				id={id}
				name={name}
				defaultValue={defaultValue}
				className="form-control"
				required={isRequired}
				placeholder={customPlaceholder}
				rows="5"
				onChange={(e) => setCharCount(e.target.value.length)}
			/>
			<div
				className={overCharacterLimit ? " text-danger fw-semibold" : ""}
				style={{
					marginTop: ".25rem",
					fontSize: ".875em",
				}}
			>
				{characterCountLabel}
			</div>
		</div>
	);
};

export default MyTextArea;
