// Reading the ATF "Listing of Federal Firearms Licensees" in the browser, so
// /noadmin/ffls can run the same import scripts/importFflList.js runs from a
// terminal.
//
// The complete file is ~11MB over ~77,000 rows and express.json() on the API
// caps a body at 100kb, so the download is cut into chunks here and posted one
// at a time. Chunks travel as base64 because the xss() middleware would
// otherwise rewrite the "&" in a business name and delete anything shaped like
// a tag before the importer ever sees it.
//
// Three things about the published file drive the code below:
//   1. The header row can carry a UTF-8 BOM and older files are Windows-1252.
//   2. Names are quoted and hold commas: "HERNANDEZ-MUNOZ, GILBERTO".
//   3. A quoted field may hold a newline, so lines cannot be split on \n.

// Raw list text per request, before base64 grows it by a third. 60000 lands
// near 80kb on the wire, under the 100kb the API accepts.
export const FFL_CHUNK_BYTES = 60000;

// Below this a file is a single state list or a truncated download, and
// pruning against it would delete every other licensee.
export const FULL_LIST_MINIMUM = 50000;

const encoder = new TextEncoder();

// How many bytes a line takes on the wire, without allocating a copy of it.
const utf8Length = (value) => {
	let bytes = 0;
	for (let index = 0; index < value.length; index += 1) {
		const code = value.charCodeAt(index);
		if (code < 0x80) bytes += 1;
		else if (code < 0x800) bytes += 2;
		else if (code >= 0xd800 && code <= 0xdbff) {
			// A surrogate pair is one 4 byte character.
			bytes += 4;
			index += 1;
		} else bytes += 3;
	}
	return bytes;
};

/**
 * UTF-8 with or without a BOM, else Windows-1252 so accented names survive.
 * Decoding here rather than on the API means the bytes that go up are always
 * UTF-8, whatever the download was.
 */
export const decodeFflBytes = (bytes) => {
	const body =
		bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf
			? bytes.subarray(3)
			: bytes;
	const utf8 = new TextDecoder("utf-8").decode(body);
	if (!utf8.includes("\uFFFD")) return utf8;

	try {
		return new TextDecoder("windows-1252").decode(body);
	} catch (err) {
		return utf8;
	}
};

/**
 * Catches the file people pick by mistake before a couple hundred requests go
 * out, and says which one it is.
 */
export const describeWrongFile = (bytes) => {
	if (!bytes || bytes.length === 0) return "the file is empty";

	const head = Array.from(bytes.subarray(0, 600), (byte) =>
		String.fromCharCode(byte),
	)
		.join("")
		.trimStart();

	if (head.startsWith("%PDF")) return "this is a PDF, not the licensee list";
	if (head.startsWith("PK"))
		return "this is a zip or an xlsx. Unzip it, or save the xlsx as CSV";
	if (/^<(\?xml|!doctype|html)/i.test(head))
		return "this is a web page, probably an ATF error page";
	return null;
};

/**
 * Tab for the current MMYY-ffl-list_complete.txt, comma for the csv exports.
 */
export const detectDelimiter = (text = "") => {
	const firstLine = `${text}`.split(/\r?\n/, 1)[0] || "";
	const tabs = (firstLine.match(/\t/g) || []).length;
	const commas = (firstLine.match(/,/g) || []).length;
	if (tabs > commas) return "\t";
	if (commas > 0) return ",";
	return tabs > 0 ? "\t" : ",";
};

/**
 * Yields one logical line at a time. A quoted field may hold a newline, so the
 * quote state has to be tracked here rather than splitting on \n.
 */
export function* iterateFflLines(text = "") {
	let line = "";
	let quoted = false;

	for (let index = 0; index < text.length; index += 1) {
		const char = text[index];

		if (char === '"') {
			quoted = !quoted;
			line += char;
			continue;
		}

		if (!quoted && (char === "\n" || char === "\r")) {
			if (char === "\r" && text[index + 1] === "\n") index += 1;
			if (line.trim() !== "") yield line;
			line = "";
			continue;
		}

		line += char;
	}

	if (line.trim() !== "") yield line;
}

export const currentListMonth = (date = new Date()) =>
	`${date.getUTCFullYear()}-${`${date.getUTCMonth() + 1}`.padStart(2, "0")}`;

/** 1226-ffl-list_complete.txt is the December 2026 list. */
export const listMonthFromFileName = (name = "") => {
	const match = `${name}`.match(
		/(?:^|[^0-9])(0[1-9]|1[0-2])(\d{2})[^0-9]*ffl/i,
	);
	if (!match) return null;
	return `20${match[2]}-${match[1]}`;
};

export const isListMonth = (value) =>
	/^\d{4}-(0[1-9]|1[0-2])$/.test(`${value}`.trim());

/**
 * Cuts the list into chunks the API will accept. Every chunk is sent with the
 * header line, so the API maps the columns itself rather than trusting the
 * browser to have read them the same way, and with the number of rows already
 * sent, so a skipped row is reported by its line in the download.
 */
export const buildFflChunks = (text, { chunkBytes = FFL_CHUNK_BYTES } = {}) => {
	const size = Math.max(Number(chunkBytes) || FFL_CHUNK_BYTES, 1000);
	const delimiter = detectDelimiter(text);
	const lines = iterateFflLines(text);

	const first = lines.next();
	if (first.done) return { header: "", delimiter, chunks: [], rows: 0 };

	const chunks = [];
	let current = [];
	let currentBytes = 0;
	let rows = 0;
	let startRow = 0;

	for (const line of lines) {
		const lineBytes = utf8Length(line) + 1;
		if (currentBytes + lineBytes > size && current.length > 0) {
			chunks.push({ startRow, text: current.join("\n") });
			startRow = rows;
			current = [];
			currentBytes = 0;
		}
		current.push(line);
		currentBytes += lineBytes;
		rows += 1;
	}

	if (current.length > 0) chunks.push({ startRow, text: current.join("\n") });

	return { header: first.value, delimiter, chunks, rows };
};

/** The chunk as base64, which is the only form the xss() middleware leaves alone. */
export const encodeFflChunk = (text) => {
	const bytes = encoder.encode(text);
	let binary = "";
	// String.fromCharCode blows the call stack somewhere above 100k arguments.
	for (let index = 0; index < bytes.length; index += 0x8000) {
		binary += String.fromCharCode.apply(
			null,
			bytes.subarray(index, index + 0x8000),
		);
	}
	return btoa(binary);
};
