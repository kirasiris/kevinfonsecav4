"use client";
import { useRef, useState, useTransition } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "react-toastify";
import {
	setAuthTokenOnServer,
	setUserOnServer,
} from "@/helpers/setTokenOnServer";
import FormButtons from "@/components/global/formbuttons";
import { broadcastAuthChange } from "@/components/global/authsync";
import { isFailure, safeFetch } from "@/helpers/filemanagerhelpers";
import {
	actionMessage,
	shakeElement,
	useIsMounted,
} from "@/components/global/actionfeedback";

const ValidateTwoFactorAuthenticationForm = () => {
	const router = useRouter();
	const awtdParams = useParams();
	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLeaving, startLeaving] = useTransition();
	const [error, setError] = useState("");

	const validateTwoFactorAuthToken = async (e) => {
		e.preventDefault();
		if (submittingRef.current) return;
		const form = e.target;
		const formData = new FormData(form);

		const rawFormData = {
			token: formData.get("token"),
		};

		const userid = awtdParams.userid;

		if (!userid) {
			toast.error("There was an error, please try again");
			startLeaving(() => router.push(`/auth/login`));
			return;
		}

		submittingRef.current = true;
		setIsSubmitting(true);
		setError("");

		const res = await safeFetch(
			`/auth/2fa/validate/${userid}`,
			"POST",
			"no-cache",
			rawFormData,
			undefined,
			false,
			false,
		);

		let failure = isFailure(res)
			? actionMessage(res, "Could not validate the token")
			: "";

		if (!failure) {
			try {
				await setAuthTokenOnServer(res?.token);

				const loadUser = await safeFetch(`/auth/me`, "GET", "default");

				await setUserOnServer(await loadUser?.data);
			} catch (err) {
				failure = err?.message || "Could not log you in";
			}
		}

		submittingRef.current = false;
		if (!isMountedRef.current) return;
		setIsSubmitting(false);

		if (failure) {
			setError(failure);
			shakeElement(form);
			return;
		}
		// A tab left open on a signed out page should not stay that way
		broadcastAuthChange("login");
		startLeaving(() => router.push(`/auth/profile`));
	};

	return (
		<form onSubmit={validateTwoFactorAuthToken} onReset={() => setError("")}>
			<label htmlFor="token" className="form-label">
				Token
			</label>
			<input
				id="token"
				name="token"
				defaultValue=""
				type="text"
				className="form-control mb-3"
				required
				placeholder="012 345"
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

export default ValidateTwoFactorAuthenticationForm;
