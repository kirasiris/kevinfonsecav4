"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { isFailure, safeFetch } from "@/helpers/filemanagerhelpers";
import { useIsMounted } from "@/components/global/filemanagerui";
import {
	actionMessage,
	shakeElement,
} from "@/components/global/actionfeedback";

const StripePayoutSettingsForm = () => {
	const router = useRouter();
	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLeaving, startLeaving] = useTransition();
	const [error, setError] = useState("");

	const pending = isSubmitting || isLeaving;

	const fetchStripeAccountSettings = async (e) => {
		e.preventDefault();
		if (submittingRef.current) return;
		const form = e.target;

		submittingRef.current = true;
		setIsSubmitting(true);
		setError("");

		const res = await safeFetch(
			`/protected/stripe/accounts/payoutsettings`,
			"GET",
			"no-cache",
			{},
			undefined,
			false,
			false,
		);

		submittingRef.current = false;
		if (!isMountedRef.current) return;
		setIsSubmitting(false);

		const url = res?.data?.url;
		if (isFailure(res) || !/^https:\/\//i.test(url || "")) {
			setError(actionMessage(res, "Could not open your payout settings"));
			shakeElement(form);
			return;
		}
		startLeaving(() => router.push(url));
	};

	return (
		<form onSubmit={fetchStripeAccountSettings}>
			{error && (
				<div
					className="alert alert-danger py-2 px-3 mt-2 mb-0 small"
					role="alert"
				>
					{error}
				</div>
			)}
			<button
				type="submit"
				className="btn btn-secondary btn-sm my-2"
				aria-disabled={pending}
				disabled={pending}
			>
				{pending ? "Processing..." : <>Payout&nbsp;settings</>}
			</button>
		</form>
	);
};

export default StripePayoutSettingsForm;
