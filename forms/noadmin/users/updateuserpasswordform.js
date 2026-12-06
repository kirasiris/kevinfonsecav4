"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { isFailure, safeFetch } from "@/helpers/filemanagerhelpers";
import FormButtons from "@/components/global/formbuttons";
import { useIsMounted } from "@/components/global/filemanagerui";
import {
	actionMessage,
	shakeElement,
} from "@/components/global/actionfeedback";

const UpdateUserPasswordForm = ({ object = {} }) => {
	const router = useRouter();
	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLeaving, startLeaving] = useTransition();
	const [error, setError] = useState("");

	const upgradeUserPassword = async (e) => {
		e.preventDefault();
		if (submittingRef.current) return;
		const form = e.target;
		const formData = new FormData(form);

		const rawFormData = {
			newpassword: formData.get("newpassword"),
			newpassword2: formData.get("newpassword2"),
			registeredFrom: process.env.NEXT_PUBLIC_WEBSITE_NAME,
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
			`/noadmin/users/${object?.data?._id}/updatepassword`,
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
			setError(actionMessage(res, "Could not update the password"));
			shakeElement(form);
			return;
		}
		toast.success(`User password updated`);
		startLeaving(() => router.push(`/noadmin/users`));
	};

	return (
		<form
			key={object?.data?._id}
			onSubmit={upgradeUserPassword}
			onReset={() => setError("")}
		>
			<div className="row">
				<div className="col">
					<label htmlFor="newpassword" className="form-label">
						Password
					</label>
					<input
						id="newpassword"
						name="newpassword"
						defaultValue=""
						type="password"
						className="form-control mb-3"
						placeholder="******"
					/>
					<label htmlFor="newpassword2" className="form-label">
						Confirm Password?
					</label>
					<input
						id="newpassword2"
						name="newpassword2"
						defaultValue=""
						type="password"
						className="form-control"
						placeholder="******"
					/>
				</div>
			</div>
			<br />
			{error && (
				<div className="alert alert-danger py-2 px-3 mb-3 small" role="alert">
					{error}
				</div>
			)}
			<FormButtons pending={isSubmitting || isLeaving} />
		</form>
	);
};

export default UpdateUserPasswordForm;
