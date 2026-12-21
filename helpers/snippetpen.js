import he from "he";

export const PEN_PANES = [
	{ id: "html", label: "HTML", color: "#e34f26" },
	{ id: "css", label: "CSS", color: "#2965f1" },
	{ id: "js", label: "JS", color: "#f0db4f" },
];

export const PEN_SANDBOX =
	"allow-scripts allow-modals allow-popups allow-forms allow-downloads";

export const PEN_CSS_LINKS = [
	"https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css",
];

export const PEN_JS_LINKS = [
	"https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js",
];

const decode = (value) => (typeof value === "string" ? he.decode(value) : "");

const escapeText = (value) =>
	String(value)
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;");

export const penCode = (object = {}) => ({
	html: decode(object?.code?.html),
	css: decode(object?.code?.css),
	js: decode(object?.code?.javascript),
});

export const penIsEmpty = (code = {}) =>
	`${code.html || ""}${code.css || ""}${code.js || ""}`.trim() === "";

export const penDocument = ({ title = "", html = "", css = "", js = "" }) =>
	`<!DOCTYPE html>
<html lang="en">
	<head>
		<meta charset="utf-8">
		<meta name="viewport" content="width=device-width, initial-scale=1">
		<title>${escapeText(title)}</title>
		${PEN_CSS_LINKS.map(
			(href) =>
				`<link rel="stylesheet" href="${href}" media="all" crossorigin="anonymous">`,
		).join("")}
		<style>${css}</style>
		<script>window.console = window.console || { log() {} };</script>
	</head>
	<body>
		${html}
		${PEN_JS_LINKS.map(
			(src) => `<script src="${src}" crossorigin="anonymous"></script>`,
		).join("")}
		<script id="rendered-js">${js}</script>
	</body>
</html>`;
