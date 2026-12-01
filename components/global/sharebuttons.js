"use client";

const EMAIL_EXCERPT_LENGTH = 280;
const ENTITIES = {
	amp: "&",
	lt: "<",
	gt: ">",
	quot: '"',
	apos: "'",
	nbsp: " ",
};

const toQuery = (params) => {
	const query = Object.entries(params)
		.filter(([, value]) => value)
		.map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
		.join("&");
	return query ? `?${query}` : "";
};

const decodeEntity = (entity, name) => {
	if (name[0] !== "#") return ENTITIES[name.toLowerCase()] ?? entity;
	const code =
		name[1] === "x" || name[1] === "X"
			? parseInt(name.slice(2), 16)
			: Number(name.slice(1));
	const valid =
		code > 0 && code <= 0x10ffff && (code < 0xd800 || code > 0xdfff);
	return valid ? String.fromCodePoint(code) : entity;
};

const toPlainText = (html) =>
	String(html ?? "")
		.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ")
		.replace(/<[^>]*>/g, " ")
		.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, decodeEntity)
		.replace(/\s+/g, " ")
		.trim();

const excerpt = (html) => {
	const text = toPlainText(html);
	// Cut by code point: half an emoji is a lone surrogate, and
	// encodeURIComponent throws on those.
	const chars = Array.from(text);
	if (chars.length <= EMAIL_EXCERPT_LENGTH) return text;
	const cut = chars.slice(0, EMAIL_EXCERPT_LENGTH).join("");
	const lastSpace = cut.lastIndexOf(" ");
	return `${lastSpace > 0 ? cut.slice(0, lastSpace) : cut}…`;
};

const SHARE_NETWORKS = {
	email: {
		label: "Share by email",
		icon: "fa-solid fa-envelope",
		color: "#7f7f7f",
		link: ({ url, title, text }) =>
			`mailto:${toQuery({
				subject: title,
				body: [excerpt(text), url].filter(Boolean).join("\r\n\r\n"),
			})}`,
	},
	facebook: {
		label: "Share on Facebook",
		icon: "fa-brands fa-facebook-f",
		color: "#0866FF",
		popup: { width: 550, height: 400 },
		link: ({ url }) =>
			`https://www.facebook.com/sharer/sharer.php${toQuery({ u: url })}`,
	},
	x: {
		label: "Share on X",
		icon: "fa-brands fa-x-twitter",
		color: "#000000",
		popup: { width: 550, height: 400 },
		link: ({ url, title }) =>
			`https://x.com/intent/post${toQuery({ url, text: title })}`,
	},
	reddit: {
		label: "Share on Reddit",
		icon: "fa-brands fa-reddit-alien",
		color: "#FF4500",
		popup: { width: 660, height: 460 },
		link: ({ url, title }) =>
			`https://www.reddit.com/submit${toQuery({ url, title })}`,
	},
	whatsapp: {
		label: "Share on WhatsApp",
		icon: "fa-brands fa-whatsapp",
		color: "#25D366",
		popup: { width: 550, height: 400 },
		link: ({ url, title }) =>
			`https://wa.me/${toQuery({ text: [title, url].filter(Boolean).join(" ") })}`,
	},
	pinterest: {
		label: "Pin on Pinterest",
		icon: "fa-brands fa-pinterest-p",
		color: "#E60023",
		popup: { width: 1000, height: 730 },
		link: ({ url, title, media }) =>
			`https://www.pinterest.com/pin/create/button/${toQuery({
				url,
				media,
				description: title,
			})}`,
	},
	linkedin: {
		label: "Share on LinkedIn",
		icon: "fa-brands fa-linkedin-in",
		color: "#0077B5",
		popup: { width: 750, height: 600 },
		link: ({ url }) =>
			`https://www.linkedin.com/sharing/share-offsite/${toQuery({ url })}`,
	},
	telegram: {
		label: "Share on Telegram",
		icon: "fa-brands fa-telegram",
		color: "#26A5E4",
		popup: { width: 550, height: 400 },
		link: ({ url, title }) =>
			`https://t.me/share/url${toQuery({ url, text: title })}`,
	},
};

const DEFAULT_NETWORKS = Object.keys(SHARE_NETWORKS);

const openSharePopup = (event, { width, height }) => {
	// Modified clicks keep the browser's new tab/window behavior, and touch
	// devices keep the plain link so WhatsApp or Telegram can open their app.
	const modified =
		event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
	if (
		modified ||
		!window.matchMedia("(hover: hover) and (pointer: fine)").matches
	) {
		return;
	}
	event.preventDefault();
	const left = Math.round(window.screenX + (window.outerWidth - width) / 2);
	const top = Math.round(window.screenY + (window.outerHeight - height) / 2);
	window.open(
		event.currentTarget.href,
		"_blank",
		`popup,noopener,noreferrer,width=${width},height=${height},left=${left},top=${top}`,
	);
};

const ShareButtons = ({
	url,
	title,
	text,
	media,
	size = 45,
	networks = DEFAULT_NETWORKS,
}) => {
	const tileSize = Number(size) || 45;
	const data = { url, title, text, media };

	return (
		<ul
			aria-label="Share"
			className="list-unstyled d-flex flex-wrap gap-1 mb-0"
		>
			{networks.map((key) => {
				const network = SHARE_NETWORKS[key];
				if (!network) return null;
				return (
					<li key={key}>
						<a
							href={network.link(data)}
							target={network.popup ? "_blank" : undefined}
							rel={network.popup ? "noopener noreferrer" : undefined}
							title={network.label}
							onClick={
								network.popup
									? (event) => openSharePopup(event, network.popup)
									: undefined
							}
							className="d-flex align-items-center justify-content-center text-white text-decoration-none"
							style={{
								width: tileSize,
								height: tileSize,
								fontSize: Math.round(tileSize * 0.45),
								backgroundColor: network.color,
							}}
						>
							<i className={network.icon} aria-hidden="true" />
							<span className="visually-hidden">{network.label}</span>
						</a>
					</li>
				);
			})}
		</ul>
	);
};

export default ShareButtons;
