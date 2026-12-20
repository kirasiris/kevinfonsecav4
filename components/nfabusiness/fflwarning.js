"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { isFailure, safeFetch } from "@/helpers/filemanagerhelpers";
import { useIsMounted } from "@/components/global/filemanagerui";
import {
	fflExpirationNotice,
	findFflNumber,
	normalizeFflRecord,
} from "@/helpers/fflhelpers";

const LOOKUP_ENDPOINT = "/global/ffls";

const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

const TONES = {
	danger: "fa-triangle-exclamation",
	warning: "fa-triangle-exclamation",
	info: "fa-circle-info",
};

const lookups = new Map();

const lookupLicensee = (number) => {
	if (!lookups.has(number)) {
		lookups.set(
			number,
			safeFetch(
				`${LOOKUP_ENDPOINT}/${encodeURIComponent(number)}`,
				"GET",
				"no-cache",
			).then((res) =>
				isFailure(res) || !res?.data ? null : normalizeFflRecord(res),
			),
		);
	}
	return lookups.get(number);
};

const FflWarning = ({
	text = "",
	transferredOn = null,
	verify = true,
	className = "small mt-1",
}) => {
	const hydrated = useSyncExternalStore(
		subscribe,
		getClientSnapshot,
		getServerSnapshot,
	);
	const isMountedRef = useIsMounted();
	const [checked, setChecked] = useState(null);

	const license = hydrated ? findFflNumber(text) : null;
	const number = license?.number || "";

	const stale = Boolean(license?.expiration?.expired);

	useEffect(() => {
		if (!verify || !stale || !number) return undefined;

		let active = true;
		lookupLicensee(number).then((record) => {
			if (active && isMountedRef.current) setChecked({ number, record });
		});

		return () => {
			active = false;
		};
	}, [verify, stale, number, isMountedRef]);

	const record = checked?.number === number ? checked.record : null;
	const notice = license
		? fflExpirationNotice(license, { transferredOn, record })
		: null;

	if (!notice) return null;

	return (
		<div
			className={`text-${notice.tone} ${className}`.trim()}
			role={notice.tone === "danger" ? "alert" : undefined}
		>
			<span className="badge text-bg-secondary me-2">{license.number}</span>
			<span key={notice.tone}>
				<i
					className={`fa-solid ${TONES[notice.tone]} align-middle me-2`}
					aria-hidden="true"
				/>
			</span>
			<strong>{notice.label}.</strong>&nbsp;{notice.detail}
		</div>
	);
};

export default FflWarning;
