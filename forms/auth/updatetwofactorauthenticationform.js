"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { isFailure, safeFetch } from "@/helpers/filemanagerhelpers";
import { useIsMounted } from "@/components/global/filemanagerui";
import {
	actionMessage,
	shakeElement,
} from "@/components/global/actionfeedback";

const UpdateTwoFactorAuthenticationForm = ({
	enabled = false,
	pendingVerification = false,
}) => {
	const router = useRouter();
	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isRefreshing, startRefreshing] = useTransition();
	const [error, setError] = useState("");

	const pending = isSubmitting || isRefreshing;
	const isOn = enabled || pendingVerification;
	const label = enabled
		? "Enabled"
		: pendingVerification
			? "Awaiting verification"
			: "Disabled";
	const variant = enabled
		? "success"
		: pendingVerification
			? "warning"
			: "secondary";

	const toggleTwoFactorAuthentication = async (e) => {
		e.preventDefault();
		if (submittingRef.current) return;
		const form = e.target;

		submittingRef.current = true;
		setIsSubmitting(true);
		setError("");

		const res = await safeFetch(
			`/auth/2fa/${isOn ? "disable" : "enable"}`,
			"PUT",
			"no-cache",
			{
				website: "beFree",
			},
			undefined,
			false,
			false,
		);

		submittingRef.current = false;
		if (!isMountedRef.current) return;
		setIsSubmitting(false);

		if (isFailure(res)) {
			setError(
				actionMessage(
					res,
					isOn ? "Could not turn off 2FA" : "Could not turn on 2FA",
				),
			);
			shakeElement(form);
			return;
		}
		toast.success(
			isOn
				? "2FA has been turned off"
				: "Scan the QR code, then follow the link we emailed you",
		);
		startRefreshing(() => router.refresh());
	};

	return (
		<form onSubmit={toggleTwoFactorAuthentication}>
			{error && (
				<div className="alert alert-danger py-2 px-3 mb-3 small" role="alert">
					{error}
				</div>
			)}
			{pendingVerification && !error && (
				<div className="alert alert-warning py-2 px-3 mb-3 small" role="alert">
					Your&nbsp;authenticator&nbsp;token&nbsp;was&nbsp;created&nbsp;but&nbsp;nobody&nbsp;has&nbsp;verified&nbsp;it&nbsp;yet.
					Follow&nbsp;the&nbsp;link&nbsp;in&nbsp;your&nbsp;email&nbsp;to&nbsp;finish,&nbsp;or&nbsp;turn&nbsp;2FA&nbsp;off&nbsp;and&nbsp;start&nbsp;over.
				</div>
			)}
			<button
				type="submit"
				className={`btn btn-${variant} btn-sm float-start`}
				aria-label={
					pending ? undefined : `${label}, turn ${isOn ? "off" : "on"} 2FA`
				}
				aria-disabled={pending}
				disabled={pending}
			>
				{pending ? "Processing..." : label}
			</button>
		</form>
	);
};

export default UpdateTwoFactorAuthenticationForm;
