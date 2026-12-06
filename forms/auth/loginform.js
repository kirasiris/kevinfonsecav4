"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "react-toastify";
import { startAuthentication } from "@simplewebauthn/browser";
import {
	setAuthTokenOnServer,
	setUserOnServer,
} from "@/helpers/setTokenOnServer";
import FormButtons from "@/components/global/formbuttons";
import { isFailure, safeFetch } from "@/helpers/filemanagerhelpers";
import { safeReturnPage } from "@/helpers/returnpage";
import { useIsMounted } from "@/components/global/filemanagerui";
import {
	actionMessage,
	shakeElement,
} from "@/components/global/actionfeedback";

function normalizeAuthenticationOptions(options) {
	const normalized = { ...options };

	// Normalize challenge
	if (typeof normalized.challenge !== "string") {
		throw new Error("Challenge must be a base64url string");
	}

	// Normalize allowCredentials
	if (Array.isArray(normalized.allowCredentials)) {
		normalized.allowCredentials = normalized.allowCredentials.map((cred) => {
			let id = cred.id;

			// Case: Buffer serialized from backend
			if (typeof id === "object" && id?.data) {
				id = Uint8Array.from(id.data);
			}

			// Case: ArrayBuffer
			if (id instanceof ArrayBuffer) {
				id = new Uint8Array(id);
			}

			// Case: string (best case)
			if (typeof id !== "string" && !(id instanceof Uint8Array)) {
				console.error("Invalid credential ID:", cred.id);
				throw new Error("Invalid allowCredentials id format");
			}

			return {
				...cred,
				id,
				transports: cred.transports || ["internal"],
			};
		});
	}

	return normalized;
}

function webAuthnErrorMessage(err) {
	console.error("WebAuthn error:", err);

	if (err?.name === "NotAllowedError") {
		return "Authentication was cancelled or not permitted. Make sure FaceID, fingerprint, or PIN is set up on this device.";
	}
	if (err?.name === "InvalidStateError") {
		return "This credential is already registered.";
	}
	if (err?.name === "SecurityError") {
		return "Security error: domain mismatch or insecure context.";
	}
	if (err?.name === "AbortError") {
		return "Authentication aborted.";
	}
	return "Unexpected authentication error: " + err?.message;
}

async function signIn(rawFormData) {
	let res = await safeFetch(
		`/auth/login`,
		"POST",
		"no-cache",
		rawFormData,
		undefined,
		false,
		false,
	);
	if (isFailure(res)) {
		return { error: actionMessage(res, "Could not log you in") };
	}

	// If 2fa enabled
	if (res?.data?.twoFactorTokenEnabled) {
		return {
			info: "Please enter your 2FA token",
			next: `/auth/validatetwofactorauth/${res?.data?._id}`,
		};
	}

	// If passkey enabled
	if (res?.data?.biometricsEnabled) {
		const challengeRes = await safeFetch(
			`/auth/2fa/passkey/challenge/${res?.data?._id}`,
			"PUT",
			"no-cache",
			{},
			undefined,
			false,
			false,
		);
		if (isFailure(challengeRes)) {
			return {
				error: actionMessage(challengeRes, "Could not start the passkey check"),
			};
		}

		let authResponse;

		try {
			const options = normalizeAuthenticationOptions(
				challengeRes.biometricOptions,
			);
			authResponse = await startAuthentication({ optionsJSON: options });
		} catch (err) {
			return { error: webAuthnErrorMessage(err) };
		}

		res = await safeFetch(
			`/auth/2fa/passkey/verify/${res?.data?._id}`,
			"PUT",
			"no-cache",
			{
				authResponse: authResponse,
			},
			undefined,
			false,
			false,
		);
		if (isFailure(res)) {
			return {
				error: actionMessage(res, "Your passkey could not be verified"),
			};
		}
	}

	try {
		// Else continue,
		// furthermore, setAuthTokenOnServer needs to be prior to setUserOnServer
		await setAuthTokenOnServer(res?.token);

		const loadUser = await safeFetch(`/auth/me`, "GET", "default");

		await setUserOnServer(await loadUser?.data);
	} catch (err) {
		return { error: err?.message || "Could not log you in" };
	}

	return {};
}

const LoginForm = () => {
	const router = useRouter();
	const awtdSearchParams = useSearchParams();
	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLeaving, startLeaving] = useTransition();
	const [error, setError] = useState("");

	const loginAccount = async (e) => {
		e.preventDefault();
		if (submittingRef.current) return;
		const form = e.target;
		const formData = new FormData(form);

		const rawFormData = {
			email: formData.get("email"),
			password: formData.get("password"),
			captcha: formData.get("captcha"),
			website: process.env.NEXT_PUBLIC_WEBSITE_NAME,
		};

		if (rawFormData.captcha !== "5") {
			setError("There was an error, try again");
			shakeElement(form);
			return;
		}

		submittingRef.current = true;
		setIsSubmitting(true);
		setError("");

		const { error: failure, info, next } = await signIn(rawFormData);

		submittingRef.current = false;
		if (!isMountedRef.current) return;
		setIsSubmitting(false);

		if (failure) {
			setError(failure);
			shakeElement(form);
			return;
		}
		if (info) toast.info(info);
		const returnpage =
			next ||
			safeReturnPage(awtdSearchParams.get("returnpage"), `/auth/profile`);
		startLeaving(() => router.push(returnpage));
	};

	return (
		<form onSubmit={loginAccount} onReset={() => setError("")}>
			<label htmlFor="email" className="form-label">
				Email
			</label>
			<input
				id="email"
				name="email"
				defaultValue=""
				type="email"
				className="form-control mb-3"
				required
				placeholder="john@doe.com"
			/>
			<label htmlFor="password" className="form-label">
				Password
			</label>
			<input
				id="password"
				name="password"
				defaultValue=""
				type="password"
				className="form-control mb-3"
				placeholder="******"
			/>
			<label htmlFor="captcha" className="form-label">
				Captcha: 3+2?
			</label>
			<input
				id="captcha"
				name="captcha"
				defaultValue=""
				type="number"
				className="form-control mb-3"
				required
				placeholder="0"
			/>
			{error && (
				<div className="alert alert-danger py-2 px-3 mb-3 small" role="alert">
					{error}
				</div>
			)}
			<FormButtons pending={isSubmitting || isLeaving} />
		</form>
	);
};

export default LoginForm;
