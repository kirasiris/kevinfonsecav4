"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { isFailure, safeFetch } from "@/helpers/filemanagerhelpers";
import { useIsMounted } from "@/components/global/filemanagerui";
import {
	actionMessage,
	shakeElement,
} from "@/components/global/actionfeedback";

const RequestStripeOnboardingLinkForm = ({ userId = "" }) => {
	const router = useRouter();
	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isRefreshing, startRefreshing] = useTransition();

	const pending = isSubmitting || isRefreshing;

	const assignStripeOnBoardingLink = async (e) => {
		e.preventDefault();
		if (submittingRef.current) return;
		const form = e.target;

		submittingRef.current = true;
		setIsSubmitting(true);

		const res = await safeFetch(
			`/protected/stripe/accounts/${userId}/assignstripeonboardinglink`,
			"PUT",
			"no-cache",
			{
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
			toast.error(actionMessage(res, "Could not create your onboarding link"));
			shakeElement(form);
			return;
		}
		toast.success("Onboarding link created and emailed to you");
		startRefreshing(() => router.refresh());
	};

	return (
		<form onSubmit={assignStripeOnBoardingLink}>
			<button
				type="submit"
				className="btn btn-secondary btn-sm"
				aria-disabled={pending}
				disabled={pending}
			>
				{pending ? "Processing..." : "Request OnBoardLink"}
			</button>
		</form>
	);
};

export default RequestStripeOnboardingLinkForm;
