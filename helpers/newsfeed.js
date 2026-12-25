import he from "he";

/**
 * The dashboards read a handful of public feeds so the admin sees what moved
 * in technology and in the law the shop sells under, without leaving the
 * page. Every source below answers with RSS 2.0 or Atom over https and
 * publishes it for this purpose, so nothing here scrapes a website.
 *
 * Each dashboard asks for the half it is about: `/noadmin` runs the site, so
 * it reads technology, and `/nfabusiness` runs the gun shop, so it reads the
 * law. `topics` is what picks between them, and a page that wants both just
 * leaves it out.
 */

const FIREARMS =
	/\b(gun|guns|gunmaker|firearm|firearms|ammunition|ammo|rifle|rifles|shotgun|pistol|handgun|silencer|suppressor|second amendment|2a|concealed carry|open carry|license to carry|ltc|nfa|atf)\b/i;

export const NEWS_SOURCES = [
	{
		name: "Federal Register",
		label: "ATF rulemaking",
		topic: "Firearms law",
		// The Federal Register publishes a feed per agency: this one is every
		// document the Bureau of Alcohol, Tobacco, Firearms and Explosives files
		url: "https://www.federalregister.gov/api/v1/documents.rss?conditions%5Bagencies%5D%5B%5D=alcohol-tobacco-firearms-and-explosives-bureau",
	},
	{
		name: "Federal Register",
		label: "Firearms rules",
		topic: "Firearms law",
		// Rules and proposed rules mentioning firearms, whichever agency filed
		// them, which is where a change to the law shows up first. The search
		// reads the whole document, so a rule about something else that merely
		// mentions firearms comes back too and is dropped by the title
		url: "https://www.federalregister.gov/api/v1/documents.rss?conditions%5Bterm%5D=firearms&conditions%5Btype%5D%5B%5D=RULE&conditions%5Btype%5D%5B%5D=PRORULE",
		match: FIREARMS,
	},
	{
		name: "The Reload",
		label: "Gun law",
		topic: "Firearms law",
		// A newsroom that covers nothing but firearms law and the trade, which
		// is what keeps this half of the card filled between federal filings
		url: "https://thereload.com/feed/",
	},
	{
		name: "The Texas Tribune",
		label: "Texas",
		topic: "Firearms law",
		// A statewide newsroom with no section feed for guns, so the main feed
		// is read and only the firearms stories are kept
		url: "https://www.texastribune.org/feeds/main/",
		match: FIREARMS,
	},
	{
		name: "NIST",
		label: "Standards",
		topic: "Technology",
		url: "https://www.nist.gov/news-events/news/rss.xml",
	},
	{
		name: "CISA",
		label: "Security",
		topic: "Technology",
		url: "https://www.cisa.gov/news.xml",
	},
	{
		name: "Ars Technica",
		label: "Industry",
		topic: "Technology",
		url: "https://feeds.arstechnica.com/arstechnica/index",
	},
];

const USER_AGENT =
	"Mozilla/5.0 (compatible; KevinFonsecaDashboard/1.0; +https://github.com/kirasiris/kevinfonsecav4)";

// Half an hour is often enough for a dashboard and gentle on the publishers
const REVALIDATE_SECONDS = 1800;

// A feed nobody can reach must not hold the whole page up
const TIMEOUT_MS = 6000;

// Nothing is rendered as HTML, so a feed cannot inject markup into the page:
// CDATA is unwrapped, tags are dropped and only the text is kept
const clean = (raw = "") => {
	const text = he.decode(
		`${raw}`
			.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
			.replace(/<[^>]*>/g, " "),
	);

	// Some publishers escape their copy twice, so one pass leaves the reader
	// looking at &quot; and &amp; in the middle of a sentence
	const decoded = /&(?:[a-z]+|#\d+|#x[0-9a-f]+);/i.test(text)
		? he.decode(text)
		: text;

	return decoded.replace(/\s+/g, " ").trim();
};

const firstTag = (block, names) => {
	for (const name of names) {
		const match = block.match(
			new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`, "i"),
		);
		if (match && clean(match[1])) return clean(match[1]);
	}
	return "";
};

// RSS puts the address between the tags, Atom hangs it off a self closing one
const linkOf = (block) => {
	const inline = firstTag(block, ["link"]);
	if (inline) return inline;

	const href = block.match(
		/<link\b[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["']/i,
	);
	if (href) return he.decode(href[1]);

	const anyHref = block.match(/<link\b[^>]*href=["']([^"']+)["']/i);
	return anyHref ? he.decode(anyHref[1]) : "";
};

const dateOf = (block) => {
	const raw = firstTag(block, ["pubDate", "published", "updated", "dc:date"]);
	if (!raw) return null;

	const parsed = new Date(raw);
	return Number.isNaN(parsed.getTime()) ? null : parsed;
};

// Some feeds answer with the whole article, which the card has no room for
const summarize = (text = "", max = 180) => {
	if (text.length <= max) return text;
	const cut = text.slice(0, max);
	const lastSpace = cut.lastIndexOf(" ");
	return `${(lastSpace > 80 ? cut.slice(0, lastSpace) : cut).trim()}…`;
};

export const parseFeed = (xml = "", source = {}) => {
	const items = [];
	const blocks = `${xml}`.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1>/gi);

	for (const [, , block] of blocks) {
		const title = firstTag(block, ["title"]);
		const link = linkOf(block);

		if (!title || !/^https?:\/\//i.test(link)) continue;
		if (source.match && !source.match.test(title)) continue;

		const published = dateOf(block);

		items.push({
			title,
			link,
			summary: summarize(
				firstTag(block, ["description", "summary", "content"]),
			),
			publishedAt: published ? published.toISOString() : null,
			time: published ? published.getTime() : 0,
			source: source.name,
			label: source.label,
			topic: source.topic,
		});
	}

	return items;
};

const readFeed = async (source) => {
	const res = await fetch(source.url, {
		headers: {
			accept:
				"application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.8",
			"user-agent": USER_AGENT,
		},
		signal: AbortSignal.timeout(TIMEOUT_MS),
		next: { revalidate: REVALIDATE_SECONDS },
	});

	if (!res.ok) throw new Error(`${source.name} answered ${res.status}`);

	return parseFeed(await res.text(), source);
};

const keyOf = (item) =>
	`${item.link}`
		.replace(/[#?].*$/, "")
		.replace(/\/+$/, "")
		.toLowerCase();

/**
 * Taking the newest items outright would hand the whole card to whichever
 * site publishes the most, so each feed is read in turn until the quota is
 * met, skipping anything already chosen.
 */
const take = (lists, limit, perSource, seen) => {
	const chosen = [];
	if (limit <= 0) return chosen;

	const queues = lists.map((list) =>
		list.filter((item) => !seen.has(keyOf(item))),
	);

	for (let round = 0; round < perSource; round++) {
		for (const queue of queues) {
			const item = queue[round];
			if (!item) continue;

			const key = keyOf(item);
			if (seen.has(key)) continue;

			seen.add(key);
			chosen.push(item);

			if (chosen.length === limit) return chosen;
		}
	}

	return chosen;
};

// The law moves slower than the trade press, so each half of the card is
// filled on its own before either one is allowed to spill into the other
export const TOPICS = ["Firearms law", "Technology"];

export async function getDashboardNews({
	limit = 10,
	perSource = 3,
	topics = TOPICS,
} = {}) {
	// Asked for in the order the card fills them, not in the order the caller
	// happened to list them, and anything that is not a topic is ignored
	const wanted = TOPICS.filter((topic) => topics.includes(topic));

	// A feed nobody is going to read is a feed nobody has to wait for
	const sources = NEWS_SOURCES.filter((source) =>
		wanted.includes(source.topic),
	);

	const settled = await Promise.allSettled(sources.map(readFeed));

	const lists = [];
	const unavailable = [];

	settled.forEach((result, index) => {
		const source = sources[index];

		// A feed that answered with nothing on topic is not a feed that is
		// down, and saying so would send the reader looking for a fault
		if (result.status !== "fulfilled") {
			unavailable.push(`${source.name} (${source.label})`);
			return;
		}

		if (result.value.length === 0) return;

		lists.push({
			topic: source.topic,
			items: [...result.value].sort((a, b) => b.time - a.time),
		});
	});

	const seen = new Set();
	const chosen = [];
	const share = Math.ceil(limit / (wanted.length || 1));

	for (const topic of wanted) {
		chosen.push(
			...take(
				lists.filter((list) => list.topic === topic).map((list) => list.items),
				Math.min(share, limit - chosen.length),
				perSource,
				seen,
			),
		);
	}

	// One topic being quiet should still leave the reader with ten stories
	chosen.push(
		...take(
			lists.map((list) => list.items),
			limit - chosen.length,
			perSource * 3,
			seen,
		),
	);

	return {
		items: chosen.sort((a, b) => b.time - a.time),
		unavailable,
		checkedAt: new Date().toISOString(),
	};
}
