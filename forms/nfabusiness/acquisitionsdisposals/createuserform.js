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

const CreateUserForm = ({ object = {} }) => {
	const router = useRouter();
	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLeaving, startLeaving] = useTransition();
	const [error, setError] = useState("");

	const registerAccount = async (e) => {
		e.preventDefault();
		if (submittingRef.current) return;

		const form = e.target;
		const formData = new FormData(form);

		const rawFormData = {
			username: (object.email || "").split("@")[0],
			name: object.name,
			email: object.email,
			password: formData.get("password"),
			password2: formData.get("password2"),
		};

		if (rawFormData.password !== rawFormData.password2) {
			setError("Passwords do not match");
			shakeElement(form);
			return;
		}

		submittingRef.current = true;
		setIsSubmitting(true);
		setError("");

		const res = await safeFetch(
			`/noadmin/weaponacquisitionsdisposals/${object._id}/createuseraccount`,
			"POST",
			"no-cache",
			{
				...rawFormData,
				website: process.env.NEXT_PUBLIC_WEBSITE_NAME,
			},
			undefined,
			false,
			false,
		);

		submittingRef.current = false;
		if (!isMountedRef.current) return;
		setIsSubmitting(false);

		if (isFailure(res)) {
			setError(actionMessage(res, "Could not create the account"));
			shakeElement(form);
			return;
		}
		toast.success("Account registered");
		startLeaving(() =>
			router.push(`/nfabusiness/acquisitionsdisposals/read/${object._id}`),
		);
	};

	return (
		<form onSubmit={registerAccount} onReset={() => setError("")}>
			<h1>Create&nbsp;account</h1>
			<p>This&nbsp;account&nbsp;will&nbsp;be&nbsp;under&nbsp;{object.name}</p>
			<p>
				Furthermore,&nbsp;the&nbsp;following&nbsp;email&nbsp;will&nbsp;be&nbsp;used&nbsp;
				{object.email}&nbsp;also
			</p>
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
			<label htmlFor="password2" className="form-label">
				Confirm Password
			</label>
			<input
				id="password2"
				name="password2"
				defaultValue=""
				type="password"
				className="form-control mb-3"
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

export default CreateUserForm;
