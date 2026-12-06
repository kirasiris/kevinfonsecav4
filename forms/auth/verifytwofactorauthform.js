"use client";
import { useRef, useState } from "react";
import FormButtons from "@/components/global/formbuttons";
import { isFailure, safeFetch } from "@/helpers/filemanagerhelpers";
import { useIsMounted } from "@/components/global/filemanagerui";
import {
	actionMessage,
	shakeElement,
} from "@/components/global/actionfeedback";

const VerifyTwoFactorAuthenticationForm = ({ auth = {} }) => {
	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [error, setError] = useState("");
	const [displayToken, setDisplayToken] = useState("");
	const [displayText, setDisplayText] = useState(false);

	const verifyTFA = async (e) => {
		e.preventDefault();
		if (submittingRef.current) return;
		const form = e.target;
		const formData = new FormData(form);

		const rawFormData = {
			token: formData.get("token"),
			website: process.env.NEXT_PUBLIC_WEBSITE_NAME,
		};

		if (!rawFormData.token) {
			setError("Token cannot be empty");
			shakeElement(form);
			return;
		}

		submittingRef.current = true;
		setIsSubmitting(true);
		setError("");

		const res = await safeFetch(
			`/auth/2fa/verify/${auth?.data?._id}`,
			"PUT",
			"no-cache",
			rawFormData,
			undefined,
			false,
			false,
		);

		submittingRef.current = false;
		if (!isMountedRef.current) return;
		setIsSubmitting(false);

		if (isFailure(res)) {
			setError(actionMessage(res, "Could not verify the token"));
			shakeElement(form);
			return;
		}
		setDisplayText(true);
		setDisplayToken(res?.data);
		form.reset();
	};

	return (
		<form onSubmit={verifyTFA} onReset={() => setError("")}>
			<div className="form-group">
				<label htmlFor="token" className="form-label">
					Token
				</label>
				<div className="input-group">
					<input
						id="token"
						name="token"
						defaultValue=""
						type="text"
						className="form-control mb-3"
						required
						placeholder="012 345"
					/>
				</div>
			</div>
			{displayText && (
				<div className="mb-3">
					Please keep this code in a safe but accessible area. This is your{" "}
					<b>BACKUP</b> code:
					<br />
					<code>{displayToken}</code>
					<hr />
					<b>You can now close this window</b>
				</div>
			)}
			{error && (
				<div className="alert alert-danger py-2 px-3 mb-3 small" role="alert">
					{error}
				</div>
			)}
			<FormButtons pending={isSubmitting} />
		</form>
	);
};

export default VerifyTwoFactorAuthenticationForm;
