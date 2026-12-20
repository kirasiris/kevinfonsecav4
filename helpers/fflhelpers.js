// Reading a Federal Firearms License number: 1-23-456-78-9A-12345
//   1    region        1 digit
//   23   district      2 digits
//   456  county (FIPS) 3 digits
//   78   license type  2 digits
//   9A   expiration    last digit of the year + a month letter
//   12345 sequence     5 digits
// The month letters run A to M and skip I, so A is January and M is December.
export const FFL_MONTH_LETTERS = "ABCDEFGHJKLM";

export const FFL_LICENSE_TYPES = {
	"01": "Dealer in Firearms Other Than Destructive Devices (includes gunsmiths)",
	"02": "Pawnbroker in Firearms Other Than Destructive Devices",
	"03": "Collector of Curios and Relics",
	"06": "Manufacturer of Ammunition for Firearms",
	"07": "Manufacturer of Firearms Other Than Destructive Devices",
	"08": "Importer of Firearms Other Than Destructive Devices",
	"09": "Dealer in Destructive Devices",
	10: "Manufacturer of Destructive Devices",
	11: "Importer of Destructive Devices",
};

// Types that can hold a Special Occupational Tax stamp and therefore handle
// NFA items. 03 collectors and 06 ammunition makers cannot.
export const NFA_LICENSE_TYPES = new Set([
	"01",
	"02",
	"07",
	"08",
	"09",
	"10",
	"11",
]);

const FFL_PATTERN = new RegExp(
	`(\\d)[-\\s]?(\\d{2})[-\\s]?(\\d{3})[-\\s]?(\\d{2})[-\\s]?(\\d[${FFL_MONTH_LETTERS}])[-\\s]?(\\d{5})`,
	"i",
);

const MONTH_NAMES = [
	"January",
	"February",
	"March",
	"April",
	"May",
	"June",
	"July",
	"August",
	"September",
	"October",
	"November",
	"December",
];

// A license runs for three years, so a single year digit is unambiguous once
// it is resolved inside a window of six years back and three years forward.
const resolveYear = (digit, today) => {
	const thisYear = today.getFullYear();
	let year = thisYear - (thisYear % 10) + digit;
	if (year - thisYear > 3) year -= 10;
	else if (thisYear - year > 6) year += 10;
	return year;
};

/**
 * Reads the expiration code ("9F") into a month, a year and the last day the
 * license is valid. ATF licenses run through the end of the month shown.
 */
export const parseFflExpiration = (code = "", today = new Date()) => {
	const match = `${code}`.toUpperCase().match(/^(\d)([A-M])$/);
	if (!match) return null;
	const monthIndex = FFL_MONTH_LETTERS.indexOf(match[2]);
	if (monthIndex === -1) return null;

	const month = monthIndex + 1;
	const year = resolveYear(Number(match[1]), today);
	const expiresOn = new Date(year, month, 0, 23, 59, 59, 999);
	const daysLeft = Math.ceil((expiresOn - today) / 86400000);

	return {
		code: match[0],
		month,
		monthName: MONTH_NAMES[monthIndex],
		year,
		expiresOn,
		expired: expiresOn < today,
		daysLeft,
		expiringSoon: daysLeft >= 0 && daysLeft <= 60,
	};
};

/**
 * Pulls a license number out of free text. The A&D field holds either a name
 * and address or a name and a license number, so anything without a license
 * shaped match simply returns null.
 */
export const findFflNumber = (text = "", today = new Date()) => {
	const match = `${text}`.match(FFL_PATTERN);
	if (!match) return null;

	const [raw, region, district, county, licenseType, expirationCode, sequence] =
		match;
	const type = licenseType.toUpperCase();
	const expiration = parseFflExpiration(expirationCode, today);

	return {
		raw,
		number: [
			region,
			district,
			county,
			type,
			expirationCode.toUpperCase(),
			sequence,
		].join("-"),
		region,
		district,
		county,
		licenseType: type,
		licenseTypeName: FFL_LICENSE_TYPES[type] || "",
		knownLicenseType: Boolean(FFL_LICENSE_TYPES[type]),
		nfaEligible: NFA_LICENSE_TYPES.has(type),
		sequence,
		expiration,
	};
};

const onDate = (value) => {
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return null;
	return date;
};

const writtenDate = (date) =>
	`${MONTH_NAMES[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;

/**
 * What to say about the license number written on an A&D entry.
 *
 * The number carries the expiration the license had the day it was copied
 * into the book, so an entry from a few years back almost always reads
 * "expired" today. What makes an entry wrong is a license that had already
 * run out when the firearm changed hands, which is why `transferredOn` (the
 * receipt date) decides between the two. A license that lapsed afterwards is
 * only worth a note, and `record` (the licensee as the imported ATF list has
 * them) is what says whether they simply renewed.
 */
export const fflExpirationNotice = (
	license,
	{ transferredOn = null, record = null } = {},
) => {
	const expiration = license?.expiration;
	if (!expiration) return null;

	const expiredOn = `${expiration.monthName} ${expiration.year}`;
	const transferred = transferredOn ? onDate(transferredOn) : null;
	const renewal = record?.renewed
		? ` The ATF list shows this licensee licensed through ${record.expirationDate}, so the number on file is out of date.`
		: "";

	if (transferred && expiration.expiresOn < transferred) {
		return {
			tone: "danger",
			label: "FFL expired before this transfer",
			detail: `This license expired in ${expiredOn}, before the ${writtenDate(
				transferred,
			)} transfer.${renewal}`,
		};
	}

	if (!expiration.expired) {
		if (!expiration.expiringSoon) return null;
		return {
			tone: "warning",
			label: "FFL expires soon",
			detail: `This license runs out at the end of ${expiredOn}, ${
				expiration.daysLeft
			} ${expiration.daysLeft === 1 ? "day" : "days"} from now.`,
		};
	}

	if (record?.renewed) {
		return {
			tone: "info",
			label: "FFL renewed since",
			detail: `The number on file expired in ${expiredOn}; the ATF list shows this licensee licensed through ${record.expirationDate}.`,
		};
	}

	return {
		tone: "warning",
		label: "FFL expired",
		detail: record?.expired
			? `The ATF list still has this license expiring ${record.expirationDate}, so the licensee is not licensed today.`
			: `This license expired in ${expiredOn}. That is normal for an older entry, but check the ATF list before dealing with them again.`,
	};
};

/**
 * One line a human can read: "Type 07 - Manufacturer... expires June 2027".
 */
export const describeFflNumber = (license) => {
	if (!license) return "";
	const parts = [
		`Type ${license.licenseType}`,
		license.licenseTypeName || "Unknown license type",
	];
	if (license.expiration) {
		parts.push(
			`${license.expiration.expired ? "expired" : "expires"} ${
				license.expiration.monthName
			} ${license.expiration.year}`,
		);
	}
	return parts.join(" - ");
};

// The ATF download and a hand written API can disagree on field names, so read
// whichever of them is present.
const pick = (record, keys) => {
	for (const key of keys) {
		const value = record?.[key];
		if (value !== undefined && value !== null && `${value}`.trim() !== "")
			return `${value}`.trim();
	}
	return "";
};

/**
 * Normalizes one licensee record from the ATF list into the fields the UI
 * shows, whether it arrives camelCased or with the ATF column names.
 */
export const normalizeFflRecord = (record = {}) => {
	const data =
		record?.data && !Array.isArray(record.data) ? record.data : record;
	const street = pick(data, ["premiseStreet", "PREMISE_STREET", "street"]);
	const city = pick(data, ["premiseCity", "PREMISE_CITY", "city"]);
	const state = pick(data, ["premiseState", "PREMISE_STATE", "state"]);
	const zip = pick(data, ["premiseZipCode", "PREMISE_ZIP_CODE", "zipCode"]);

	// The API answers the lookup on the license key, which leaves the
	// expiration out, so a number copied from an old 4473 still finds the
	// licensee. expirationMatches is how it says the two disagree, and a
	// licensee who is current under a different code has simply renewed.
	const expired = typeof data.expired === "boolean" ? data.expired : null;
	const expirationMatches =
		typeof data.expirationMatches === "boolean" ? data.expirationMatches : null;

	return {
		number: pick(data, ["licenseNumber", "number", "LICENSE_NUMBER"]),
		businessName: pick(data, [
			"businessName",
			"BUSINESS_NAME",
			"tradeName",
			"LIC_TRADE_NAME",
		]),
		licenseName: pick(data, ["licenseName", "LICENSE_NAME", "name"]),
		licenseType: pick(data, ["licenseType", "LIC_TYPE", "type"]),
		expirationDate: pick(data, [
			"expirationDate",
			"EXPIRATION_DATE",
			"expires",
		]),
		expired,
		expirationMatches,
		renewed: expired === false && expirationMatches === false,
		address: [street, [city, state].filter(Boolean).join(", "), zip]
			.filter(Boolean)
			.join(" - "),
	};
};
