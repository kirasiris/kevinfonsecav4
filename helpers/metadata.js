const SITE_URL = process.env.NEXT_PUBLIC_WEBSITE_URL || "";
const TWITTER_HANDLE = "@kirasiris";
const ADSENSE_ACCOUNT = "ca-pub-7136941557526274";
const DEFAULT_POST_IMAGE = `https://w0.peakpx.com/wallpaper/61/145/HD-wallpaper-m4-carbine-assault-rifle-m4-rifle-gun-assault-rifle-weapon-carbine.jpg`;
const DEFAULT_AUTHOR = "Kevin Uriel Fonseca";

// Open Graph only accepts its own vocabulary, so the posType values used
// across the site ("page", "blog", "snippet", "user"...) are mapped onto it.
// "article" is what makes Next.js emit the article:* tags.
const OG_TYPES = {
	page: "website",
	website: "website",
	user: "profile",
	profile: "profile",
};

const ogType = (posType) => OG_TYPES[posType] || "article";

const filled = (value) =>
	value !== undefined && value !== null && `${value}`.trim() !== "";

const absoluteUrl = (path) => {
	if (!filled(path)) return undefined;
	if (/^https?:\/\//i.test(path)) return path;
	return `${SITE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
};

const metadataBase = () => {
	try {
		return new URL(SITE_URL);
	} catch {
		return undefined;
	}
};

/**
 * Builds the Metadata object for a page from the same props the old
 * `@/app/head` component took, so every page keeps the exact tags it had.
 * Returned from `generateMetadata`, which Next.js awaits before it sends any
 * HTML, so the tags always land inside <head> for crawlers that don't run JS.
 */
export function buildMetadata({
	title = ``,
	description = ``,
	favicon = "",
	postImage = DEFAULT_POST_IMAGE,
	imageWidth = ``,
	imageHeight = ``,
	videoWidth = "1873",
	videoHeight = "900",
	card = "",
	robots = "",
	category = "",
	url = "",
	author = DEFAULT_AUTHOR,
	createdAt = "",
	updatedAt = "",
	locales = "",
	posType = "post",
	siteName = "",
} = {}) {
	const localeList = Array.isArray(locales) ? locales.filter(filled) : [];
	const type = ogType(posType);
	const canonicalUrl = absoluteUrl(url);

	// Tags Next.js has no field for, written verbatim as <meta> pairs.
	const other = { "google-adsense-account": ADSENSE_ACCOUNT };
	if (filled(updatedAt)) other["og:updated_time"] = `${updatedAt}`;
	if (filled(videoWidth)) {
		other["og:video:width"] = `${videoWidth}`;
		other["twitter:player:width"] = `${videoWidth}`;
	}
	if (filled(videoHeight)) {
		other["og:video:height"] = `${videoHeight}`;
		other["twitter:player:height"] = `${videoHeight}`;
	}
	if (canonicalUrl) other["twitter:url"] = canonicalUrl;

	const images = filled(postImage)
		? [
				{
					url: postImage,
					secureUrl: postImage,
					...(filled(imageWidth) ? { width: Number(imageWidth) } : {}),
					...(filled(imageHeight) ? { height: Number(imageHeight) } : {}),
				},
		  ]
		: undefined;

	const metadata = {
		metadataBase: metadataBase(),
		alternates: {
			canonical: SITE_URL || undefined,
			...(localeList.length > 0
				? {
						languages: Object.fromEntries(
							localeList.map((locale) => [locale, `${SITE_URL}/${locale}`]),
						),
				  }
				: {}),
		},
		openGraph: {
			type,
			...(filled(title) ? { title, siteName: siteName || title } : {}),
			...(filled(description) ? { description } : {}),
			...(canonicalUrl ? { url: canonicalUrl } : {}),
			...(localeList.length > 0
				? { locale: localeList[0], alternateLocale: localeList.slice(1) }
				: {}),
			...(images ? { images } : {}),
			...(type === "article"
				? {
						...(filled(author) ? { authors: [author] } : {}),
						...(filled(category) ? { section: category } : {}),
						...(filled(createdAt) ? { publishedTime: `${createdAt}` } : {}),
						...(filled(updatedAt) ? { modifiedTime: `${updatedAt}` } : {}),
				  }
				: {}),
		},
		twitter: {
			card: filled(card) ? card : "summary",
			site: TWITTER_HANDLE,
			creator: TWITTER_HANDLE,
			...(filled(title) ? { title } : {}),
			...(filled(description) ? { description } : {}),
			...(filled(postImage) ? { images: [postImage] } : {}),
		},
		other,
	};

	if (filled(title)) metadata.title = title;
	if (filled(description)) metadata.description = description;
	if (filled(favicon)) metadata.icons = { icon: favicon };
	if (filled(robots)) metadata.robots = robots;

	return metadata;
}

export default buildMetadata;
