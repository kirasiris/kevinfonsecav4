"use client";
import { useRef, useState, useTransition } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { toast } from "react-toastify";
import FormButtons from "@/components/global/formbuttons";
import { isFailure, safeFetch } from "@/helpers/filemanagerhelpers";
import { safeReturnPage } from "@/helpers/returnpage";
import { useIsMounted } from "@/components/global/filemanagerui";
import {
	actionMessage,
	shakeElement,
} from "@/components/global/actionfeedback";

const ResetPasswordForm = () => {
	const router = useRouter();
	const awtdParams = useParams();
	const awtdSearchParams = useSearchParams();
	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLeaving, startLeaving] = useTransition();
	const [error, setError] = useState("");

	const resetPasswordAccount = async (e) => {
		e.preventDefault();
		if (submittingRef.current) return;
		const form = e.target;
		const formData = new FormData(form);

		const rawFormData = {
			password: formData.get("password"),
			password2: formData.get("password2"),
		};

		const userid = awtdParams.userid;
		const resettoken = awtdParams.resettoken;

		if (!userid || !resettoken) {
			setError("There was an error, please try again");
			shakeElement(form);
			return;
		}

		if (rawFormData.password !== rawFormData.password2) {
			setError("Passwords do not match");
			shakeElement(form);
			return;
		}

		submittingRef.current = true;
		setIsSubmitting(true);
		setError("");

		const res = await safeFetch(
			`/auth/resetpassword/${userid}/${resettoken}`,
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
			setError(actionMessage(res, "Could not update your password"));
			shakeElement(form);
			return;
		}
		toast.success("Password has been updated");
		const returnpage = safeReturnPage(
			awtdSearchParams.get("returnpage"),
			`/auth/login`,
		);
		startLeaving(() => router.push(returnpage));
	};

	return (
		<form onSubmit={resetPasswordAccount} onReset={() => setError("")}>
			<label htmlFor="password" className="form-label">
				Password
			</label>
			<input
				id="password"
				name="password"
				defaultValue=""
				type="password"
				className="form-control mb-3"
				required
				placeholder="******"
			/>
			<label htmlFor="password2" className="form-label">
				Confirm Password
			</label>
			<input
				id="password2"
				name="password2"
				defaultValue=""
				type="password"
				className="form-control mb-3"
				required
				placeholder="******"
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

export default ResetPasswordForm;
