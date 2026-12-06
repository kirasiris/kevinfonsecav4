"use client";
import { useRef, useState, useTransition } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "react-toastify";
import FormButtons from "@/components/global/formbuttons";
import { isFailure, safeFetch } from "@/helpers/filemanagerhelpers";
import { useIsMounted } from "@/components/global/filemanagerui";
import {
	actionMessage,
	shakeElement,
} from "@/components/global/actionfeedback";

const ConfirmEmailForm = () => {
	const router = useRouter();
	const awtdParams = useParams();
	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLeaving, startLeaving] = useTransition();
	const [error, setError] = useState("");

	const confirmAccount = async (e) => {
		e.preventDefault();
		if (submittingRef.current) return;
		const form = e.target;
		const formData = new FormData(form);

		const rawFormData = {
			email: formData.get("email"),
		};

		const confirmtoken = awtdParams.confirmtoken;

		if (!confirmtoken) {
			toast.error("There was an error, please try again");
			startLeaving(() => router.push("/auth/login"));
			return;
		}

		submittingRef.current = true;
		setIsSubmitting(true);
		setError("");

		const res = await safeFetch(
			`/auth/confirmemail/${confirmtoken}`,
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
			setError(actionMessage(res, "Could not confirm your account"));
			shakeElement(form);
			return;
		}
		toast.success("Account confirmed");
		startLeaving(() => router.push(`/auth/login`));
	};

	return (
		<form onSubmit={confirmAccount} onReset={() => setError("")}>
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

export default ConfirmEmailForm;
