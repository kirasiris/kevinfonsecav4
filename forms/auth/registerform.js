"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "react-toastify";
import FormButtons from "@/components/global/formbuttons";
import { isFailure, safeFetch } from "@/helpers/filemanagerhelpers";
import { useIsMounted } from "@/components/global/filemanagerui";
import {
	actionMessage,
	shakeElement,
} from "@/components/global/actionfeedback";

const RegisterForm = () => {
	const router = useRouter();
	const awtdSearchParams = useSearchParams();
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
			username: formData.get("username"),
			name: formData.get("name"),
			email: formData.get("email"),
			password: formData.get("password"),
			password2: formData.get("password2"),
			captcha: formData.get("captcha"),
			referralCode: awtdSearchParams.get("referral") || "",
			website: process.env.NEXT_PUBLIC_WEBSITE_NAME,
		};

		if (rawFormData.captcha !== "5") {
			setError("There was an error, try again");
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
			`/auth/register`,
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
			setError(actionMessage(res, "Could not create your account"));
			shakeElement(form);
			return;
		}
		toast.success("Account registered");
		toast.success(
			`An email has been sent to ${rawFormData.email}. Please verify account`,
		);
		startLeaving(() => router.push(`/auth/login`));
	};

	return (
		<form onSubmit={registerAccount} onReset={() => setError("")}>
			<label htmlFor="username" className="form-label">
				Username
			</label>
			<input
				id="username"
				name="username"
				defaultValue=""
				type="text"
				className="form-control mb-3"
				required
				placeholder="john.doe"
			/>
			<label htmlFor="name" className="form-label">
				Name
			</label>
			<input
				id="name"
				name="name"
				defaultValue=""
				type="text"
				className="form-control mb-3"
				placeholder="John Doe"
			/>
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

export default RegisterForm;
