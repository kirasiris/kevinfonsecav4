"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { startRegistration } from "@simplewebauthn/browser";
import { isFailure, safeFetch } from "@/helpers/filemanagerhelpers";
import { useIsMounted } from "@/components/global/filemanagerui";
import {
	actionMessage,
	shakeElement,
} from "@/components/global/actionfeedback";

const passkeyErrorMessage = (err) => {
	if (err?.name === "NotAllowedError") {
		return "The passkey setup was cancelled or not permitted. Make sure FaceID, fingerprint, or PIN is set up on this device.";
	}
	if (err?.name === "InvalidStateError") {
		return "This device already has a passkey for your account.";
	}
	return err?.message || "Your passkey could not be created";
};

const UpdatePasskeyForm = ({ auth = {} }) => {
	const router = useRouter();
	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLeaving, startLeaving] = useTransition();
	const [error, setError] = useState("");

	const biometricsEnabled = Boolean(auth?.data?.biometricsEnabled);
	const pending = isSubmitting || isLeaving;

	const activate = async () => {
		const res = await safeFetch(
			`/auth/2fa/passkey/enable`,
			"PUT",
			"no-cache",
			{},
			undefined,
			false,
			false,
		);
		if (isFailure(res)) {
			return actionMessage(res, "Could not start the passkey setup");
		}

		let attestResponse;

		try {
			// Pull biometricOptions from user
			attestResponse = await startRegistration({
				optionsJSON: res?.biometricOptions,
			});
		} catch (err) {
			return passkeyErrorMessage(err);
		}

		// Verify
		const passkeyVerification = await safeFetch(
			`/auth/2fa/passkey/validate/${auth?.data?._id}`,
			"PUT",
			"no-cache",
			{
				passkey: attestResponse,
				website: "beFree",
			},
			undefined,
			false,
			false,
		);
		if (isFailure(passkeyVerification)) {
			return actionMessage(
				passkeyVerification,
				"Your passkey could not be verified",
			);
		}

		if (passkeyVerification.data) {
			toast.success("Passkey registered");
		}
		return "";
	};

	const disactivate = async () => {
		const res = await safeFetch(
			`/auth/2fa/passkey/disable`,
			"PUT",
			"no-cache",
			{
				website: "beFree",
			},
			undefined,
			false,
			false,
		);
		return isFailure(res)
			? actionMessage(res, "Could not turn off your passkey")
			: "";
	};

	const togglePasskey = async (e) => {
		e.preventDefault();
		if (submittingRef.current) return;
		const form = e.target;

		submittingRef.current = true;
		setIsSubmitting(true);
		setError("");

		const failure = await (biometricsEnabled ? disactivate() : activate());

		submittingRef.current = false;
		if (!isMountedRef.current) return;
		setIsSubmitting(false);

		if (failure) {
			setError(failure);
			shakeElement(form);
			return;
		}
		toast.success("Account has been updated");
		startLeaving(() => router.push(`/auth/profile`));
	};

	return (
		<form onSubmit={togglePasskey}>
			{error && (
				<div className="alert alert-danger py-2 px-3 mb-3 small" role="alert">
					{error}
				</div>
			)}
			<button
				type="submit"
				className={`btn btn-${!biometricsEnabled ? `secondary` : `success`} btn-sm float-start`}
				aria-disabled={pending}
				disabled={pending}
			>
				{pending ? "Processing..." : biometricsEnabled ? "Enabled" : "Disabled"}
			</button>
		</form>
	);
};

export default UpdatePasskeyForm;
