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

const CreateEmailForm = ({}) => {
	const router = useRouter();
	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLeaving, startLeaving] = useTransition();
	const [error, setError] = useState("");

	const addEmail = async (e) => {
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
			`/auth/emails/add`,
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
			setError(actionMessage(res, "Could not add the email"));
			shakeElement(form);
			return;
		}
		toast.success("Account has been updated");
		startLeaving(() => router.push(`/auth/editsecurity`));
	};

	return (
		<form onSubmit={addEmail} onReset={() => setError("")}>
			<label htmlFor="email" className="form-label">
				Email
			</label>
			<input
				id="email"
				name="email"
				defaultValue=""
				type="email"
				className="form-control mb-3"
				placeholder="john.doe@demo.com"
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

export default CreateEmailForm;
