export const FFL_CHUNK_BYTES = 60000;

export const FULL_LIST_MINIMUM = 50000;

const encoder = new TextEncoder();

const utf8Length = (value) => {
	let bytes = 0;
	for (let index = 0; index < value.length; index += 1) {
		const code = value.charCodeAt(index);
		if (code < 0x80) bytes += 1;
		else if (code < 0x800) bytes += 2;
		else if (code >= 0xd800 && code <= 0xdbff) {
			bytes += 4;
			index += 1;
		} else bytes += 3;
	}
	return bytes;
};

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

export const detectDelimiter = (text = "") => {
	const firstLine = `${text}`.split(/\r?\n/, 1)[0] || "";
	const tabs = (firstLine.match(/\t/g) || []).length;
	const commas = (firstLine.match(/,/g) || []).length;
	if (tabs > commas) return "\t";
	if (commas > 0) return ",";
	return tabs > 0 ? "\t" : ",";
};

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

export const listMonthFromFileName = (name = "") => {
	const match = `${name}`.match(
		/(?:^|[^0-9])(0[1-9]|1[0-2])(\d{2})[^0-9]*ffl/i,
	);
	if (!match) return null;
	return `20${match[2]}-${match[1]}`;
};

export const isListMonth = (value) =>
	/^\d{4}-(0[1-9]|1[0-2])$/.test(`${value}`.trim());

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

export const encodeFflChunk = (text) => {
	const bytes = encoder.encode(text);
	let binary = "";
	for (let index = 0; index < bytes.length; index += 0x8000) {
		binary += String.fromCharCode.apply(
			null,
			bytes.subarray(index, index + 0x8000),
		);
	}
	return btoa(binary);
};
