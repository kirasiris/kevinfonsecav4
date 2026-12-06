"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import FormButtons from "@/components/global/formbuttons";
import { isFailure, safeFetch } from "@/helpers/filemanagerhelpers";
import { useIsMounted } from "@/components/global/filemanagerui";
import {
	actionMessage,
	shakeElement,
} from "@/components/global/actionfeedback";

const UpdatePasswordForm = ({ auth = {} }) => {
	const router = useRouter();
	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLeaving, startLeaving] = useTransition();
	const [error, setError] = useState("");

	const upgradePassword = async (e) => {
		e.preventDefault();
		if (submittingRef.current) return;
		const form = e.target;
		const formData = new FormData(form);

		const rawFormData = {
			currentpassword: formData.get("currentpassword"),
			newpassword: formData.get("newpassword"),
			newpassword2: formData.get("newpassword2"),
			token: formData.get("token"),
			website: process.env.NEXT_PUBLIC_WEBSITE_NAME,
		};

		if (rawFormData.newpassword !== rawFormData.newpassword2) {
			setError("Passwords do not match");
			shakeElement(form);
			return;
		}

		submittingRef.current = true;
		setIsSubmitting(true);
		setError("");

		const res = await safeFetch(
			`/auth/updatepassword`,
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
		toast.success("Account has been updated");
		startLeaving(() => router.push(`/auth/profile`));
	};

	return (
		<form onSubmit={upgradePassword} onReset={() => setError("")}>
			<label htmlFor="currentpassword" className="form-label">
				Current&nbsp;Password
			</label>
			<input
				id="currentpassword"
				name="currentpassword"
				type="password"
				className="form-control mb-3"
			/>
			<label htmlFor="newpassword" className="form-label">
				New&nbsp;Password
			</label>
			<input
				id="newpassword"
				name="newpassword"
				type="password"
				className="form-control mb-3"
			/>
			<label htmlFor="newpassword2" className="form-label">
				Confirm&nbsp;Password
			</label>
			<input
				id="newpassword2"
				name="newpassword2"
				type="password"
				className="form-control mb-3"
			/>
			{auth?.data?.twoFactorTokenEnabled && (
				<div className="form-group">
					<label htmlFor="token" className="form-label">
						Token
					</label>
					<div className="input-group">
						<input
							id="token"
							name="token"
							type="text"
							className="form-control mb-3"
							required
							placeholder="012 345"
						/>
					</div>
				</div>
			)}
			{error && (
				<div className="alert alert-danger py-2 px-3 mb-3 small" role="alert">
					{error}
				</div>
			)}
			<FormButtons pending={isSubmitting || isLeaving} />
		</form>
	);
};

export default UpdatePasswordForm;
