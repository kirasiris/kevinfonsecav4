"use client";
import { useId, useRef, useState } from "react";
import useSWR from "swr";
import { toast } from "react-toastify";
import { isFailure, safeFetch } from "@/helpers/filemanagerhelpers";
import { useIsMounted } from "@/components/global/filemanagerui";
import {
	actionMessage,
	shakeElement,
} from "@/components/global/actionfeedback";

const COUNT_URL = `/global/newslettersubscribers?select=_id&limit=1`;

const fetchSubscriberCount = async (url) => {
	const res = await safeFetch(
		url,
		"GET",
		"no-cache",
		{},
		undefined,
		false,
		false,
	);
	return isFailure(res) ? 0 : Number(res?.countAll) || 0;
};

const NewsletterForm = ({
	sectionClassList = `py-5`,
	headingClassList = `my-5`,
}) => {
	const fieldId = useId();
	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [error, setError] = useState("");

	const { data: subscriberCount = 0, mutate } = useSWR(
		COUNT_URL,
		fetchSubscriberCount,
	);

	const subscribeToNewsletter = async (e) => {
		e.preventDefault();
		if (submittingRef.current) return;
		const form = e.target;
		const formData = new FormData(form);

		const rawFormData = {
			name: formData.get("name"),
			email: formData.get("email"),
			captcha: formData.get("captcha"),
			website: process.env.NEXT_PUBLIC_NO_REPLY_EMAIL, // Needed for DB mass email functionality
		};

		if (rawFormData.captcha !== "5") {
			setError("Wrong captcha answer, try again");
			shakeElement(form);
			return;
		}

		submittingRef.current = true;
		setIsSubmitting(true);
		setError("");

		const res = await safeFetch(
			`/global/newslettersubscribers`,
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
			setError(actionMessage(res, "Could not subscribe you, try again"));
			shakeElement(form);
			return;
		}
		toast.success(`Thanks for subscribing!`);
		form.reset();
		mutate();
	};

	return (
		<section id="newsletter" className={sectionClassList}>
			<div className="container">
				<h2
					className={`${headingClassList} page-section-heading display-5 text-uppercase`}
				>
					Newsletter
				</h2>
				<p>
					Join&nbsp;other&nbsp;{subscriberCount}
					&nbsp;subscribers!
				</p>
				<form onSubmit={subscribeToNewsletter} onReset={() => setError("")}>
					<label htmlFor={`${fieldId}-name`} className="visually-hidden">
						Name
					</label>
					<input
						id={`${fieldId}-name`}
						name="name"
						defaultValue=""
						type="text"
						className="form-control mb-3"
						required
						autoComplete="name"
						placeholder="Enter your name"
					/>
					<label htmlFor={`${fieldId}-email`} className="visually-hidden">
						Email
					</label>
					<input
						id={`${fieldId}-email`}
						name="email"
						defaultValue=""
						type="email"
						className="form-control mb-3"
						required
						autoComplete="email"
						placeholder="Enter your email"
					/>
					<label htmlFor={`${fieldId}-captcha`} className="visually-hidden">
						Captcha: 3+2?
					</label>
					<input
						id={`${fieldId}-captcha`}
						name="captcha"
						defaultValue=""
						type="number"
						className="form-control mb-3"
						required
						placeholder="3+2 = ?"
					/>
					{error && (
						<div
							className="alert alert-danger py-2 px-3 mb-3 small"
							role="alert"
						>
							{error}
						</div>
					)}
					<button
						className="btn btn-secondary btn-sm w-100"
						type="submit"
						aria-disabled={isSubmitting}
						disabled={isSubmitting}
					>
						{isSubmitting ? "Processing..." : "Subscribe Now"}
					</button>
				</form>
				<p className="mt-3">
					Get&nbsp;to&nbsp;know&nbsp;more&nbsp;about&nbsp;my&nbsp;every&nbsp;day&nbsp;routines,&nbsp;what&nbsp;I&apos;m&nbsp;planning
					to&nbsp;build&nbsp;and&nbsp;more!
				</p>
			</div>
		</section>
	);
};

export default NewsletterForm;
