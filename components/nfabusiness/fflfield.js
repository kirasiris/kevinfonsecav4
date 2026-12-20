"use client";
import { useRef, useState, useSyncExternalStore } from "react";
import { isFailure, safeFetch } from "@/helpers/filemanagerhelpers";
import { useIsMounted } from "@/components/global/filemanagerui";
import {
	describeFflNumber,
	fflExpirationNotice,
	findFflNumber,
	normalizeFflRecord,
} from "@/helpers/fflhelpers";

const LOOKUP_ENDPOINT = "/global/ffls";

const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

const MISSING_ENDPOINT = /not found|does not exist|cannot\s+get/i;

const FflField = ({
	id = "fromWhomReceived",
	name = "fromWhomReceived",
	label = "From Whom Received",
	help = `Name and Address or Name and License Number "FFL"`,
	defaultValue = "",
	placeholder = "Shootsmart",
	required = false,
	disabled = false,
	className = "form-control",
	transferredOn = null,
}) => {
	const hydrated = useSyncExternalStore(
		subscribe,
		getClientSnapshot,
		getServerSnapshot,
	);
	const isMountedRef = useIsMounted();
	const requestIdRef = useRef(0);
	const [value, setValue] = useState(defaultValue || "");
	const [lookup, setLookup] = useState(null);

	const license = hydrated ? findFflNumber(value) : null;
	const checkedNumber = lookup?.number;
	const result = checkedNumber === license?.number ? lookup : null;
	const notice = license
		? fflExpirationNotice(license, {
				transferredOn,
				record: result?.state === "found" ? result.record : null,
			})
		: null;

	const checkLicense = async () => {
		if (!license) return;
		const requestId = requestIdRef.current + 1;
		requestIdRef.current = requestId;
		setLookup({ number: license.number, state: "checking" });

		const res = await safeFetch(
			`${LOOKUP_ENDPOINT}/${encodeURIComponent(license.number)}`,
			"GET",
			"no-cache",
		);

		if (!isMountedRef.current || requestIdRef.current !== requestId) return;

		if (!isFailure(res) && res?.data) {
			setLookup({
				number: license.number,
				state: "found",
				record: normalizeFflRecord(res),
			});
			return;
		}
		setLookup({
			number: license.number,
			state: MISSING_ENDPOINT.test(res?.message || "")
				? "missing"
				: "unavailable",
			message: res?.message || "",
		});
	};

	const statusId = `${id}-ffl-status`;

	return (
		<>
			<label htmlFor={id} className="form-label">
				{label}
			</label>
			{license && (
				<span className="badge text-bg-secondary ms-2">{license.number}</span>
			)}

			<input
				id={id}
				name={name}
				defaultValue={defaultValue}
				onChange={(e) => setValue(e.target.value)}
				type="text"
				className={className}
				required={required}
				disabled={disabled}
				placeholder={placeholder}
				aria-describedby={statusId}
				autoComplete="off"
			/>
			<small className="d-block">{help}</small>
			<div id={statusId} role="status" aria-live="polite" className="mb-3">
				{license && (
					<div className="small mt-1">
						<span className={license.knownLicenseType ? "" : "text-warning"}>
							{describeFflNumber(license)}
						</span>
						<br />
						{!license.knownLicenseType && (
							<div className="text-warning">
								{license.licenseType} is not a license type the ATF issues.
								Double&#8209;check the number.
							</div>
						)}
						{notice && (
							<div className={`text-${notice.tone}`}>
								<strong>{notice.label}.</strong>&nbsp;{notice.detail}
							</div>
						)}
						{license.knownLicenseType && !license.nfaEligible && (
							<div className="text-warning">
								Type {license.licenseType} licenses cannot transfer NFA items.
							</div>
						)}
						<button
							type="button"
							className="btn btn-secondary btn-sm"
							onClick={checkLicense}
							disabled={result?.state === "checking"}
						>
							{result?.state === "checking" ? (
								<>
									<span
										className="spinner-border spinner-border-sm align-middle me-2"
										aria-hidden="true"
									/>
									Checking the ATF list
								</>
							) : (
								<>
									<i
										className="fa-solid fa-id-card align-middle me-2"
										aria-hidden="true"
									/>
									Check the ATF list
								</>
							)}
						</button>
						{result?.state === "found" && (
							<div className="alert alert-success py-2 px-3 mt-2 mb-0">
								<strong>
									{result.record.businessName ||
										result.record.licenseName ||
										"Licensee found"}
								</strong>
								{result.record.licenseName &&
									result.record.businessName &&
									` (${result.record.licenseName})`}
								{result.record.address && <div>{result.record.address}</div>}
								{result.record.expirationDate && (
									<div>Expires {result.record.expirationDate}</div>
								)}
							</div>
						)}
						{result?.state === "missing" && (
							<div className="alert alert-warning py-2 px-3 mt-2 mb-0">
								This number is not in the imported ATF list. The list is only
								refreshed monthly and some license types are left out of it, so
								confirm it on&nbsp;
								<a
									href="https://fflezcheck.atf.gov/FFLEzCheck/"
									target="_blank"
									rel="noreferrer noopener"
								>
									ATF eZ Check
								</a>
								&nbsp;before you rely on it.
							</div>
						)}
						{result?.state === "unavailable" && (
							<div className="alert alert-secondary py-2 px-3 mt-2 mb-0">
								The licensee list is not available right now, so only the format
								was checked.
							</div>
						)}
					</div>
				)}
				{hydrated && value.trim() !== "" && !license && (
					<small className="d-block text-body-secondary mt-1">
						No license number found in this field. That is fine for a private
						party, where a name and address is what the book needs.
					</small>
				)}
			</div>
		</>
	);
};

export default FflField;
