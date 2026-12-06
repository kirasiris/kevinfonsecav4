"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "react-toastify";
import FormButtons from "@/components/global/formbuttons";
import { isFailure, safeFetch } from "@/helpers/filemanagerhelpers";
import { safeReturnPage } from "@/helpers/returnpage";
import { useIsMounted } from "@/components/global/filemanagerui";
import {
	actionMessage,
	shakeElement,
} from "@/components/global/actionfeedback";

const RecoverForm = () => {
	const router = useRouter();
	const awtdSearchParams = useSearchParams();
	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLeaving, startLeaving] = useTransition();
	const [error, setError] = useState("");

	const recoverAccount = async (e) => {
		e.preventDefault();
		if (submittingRef.current) return;
		const form = e.target;
		const formData = new FormData(form);

		const rawFormData = {
			email: formData.get("email"),
			website: process.env.NEXT_PUBLIC_WEBSITE_NAME,
		};

		submittingRef.current = true;
		setIsSubmitting(true);
		setError("");

		const res = await safeFetch(
			`/auth/forgotpassword`,
			"POST",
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
			setError(actionMessage(res, "Could not send the recovery email"));
			shakeElement(form);
			return;
		}
		toast.success(
			`An email has been sent to ${rawFormData.email} associated with this account`,
		);
		const returnpage = safeReturnPage(
			awtdSearchParams.get("returnpage"),
			`/auth/profile`,
		);
		startLeaving(() => router.push(returnpage));
	};

	return (
		<form onSubmit={recoverAccount} onReset={() => setError("")}>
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
			{error && (
				<div className="alert alert-danger py-2 px-3 mb-3 small" role="alert">
					{error}
				</div>
			)}
			<FormButtons pending={isSubmitting || isLeaving} />
		</form>
	);
};

export default RecoverForm;
