"use client";
import { useRef, useState } from "react";
import { toast } from "react-toastify";
import { isFailure, safeFetch } from "@/helpers/filemanagerhelpers";
import FormButtons from "@/components/global/formbuttons";
import { useIsMounted } from "@/components/global/filemanagerui";
import {
	actionMessage,
	shakeElement,
} from "@/components/global/actionfeedback";

const ContactForm = () => {
	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [error, setError] = useState("");

	const createContact = async (e) => {
		e.preventDefault();
		if (submittingRef.current) return;

		const form = e.target;
		const formData = new FormData(form);

		const rawFormData = {
			name: formData.get("name"),
			email: formData.get("email"),
			subject: formData.get("subject"),
			text: formData.get("text"),
			postType: "contact",
			captcha: formData.get("captcha"),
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
			`/global/contactemails`,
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
			setError(actionMessage(res, "Could not send the email"));
			shakeElement(form);
			return;
		}
		toast.success("Email sent");
		form.reset();
	};

	return (
		<form
			className="card"
			onSubmit={createContact}
			onReset={() => setError("")}
		>
			<div className="card-header">Contact form</div>
			<div className="card-body">
				<div className="row">
					<div className="col">
						<label htmlFor="name" className="form-label">
							Name
						</label>
						<input
							id="name"
							name="name"
							defaultValue=""
							type="text"
							className="form-control mb-3"
							required
							placeholder="John Doe"
						/>
					</div>
					<div className="col">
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
					</div>
				</div>
				<label htmlFor="subject" className="form-label">
					Subject
				</label>
				<select
					id="subject"
					name="subject"
					defaultValue=""
					className="form-select mb-3"
					required
				>
					<option value="none">Choose an option</option>
					<option value="suggestion">Suggestion</option>
					<option value="bug">Bug</option>
					<option value="review">Review</option>
					<option value="greetings">Greetings</option>
				</select>
				<label htmlFor="text" className="form-label">
					Text
				</label>
				<textarea
					id="text"
					name="text"
					defaultValue=""
					className="form-control mb-3"
					required
					placeholder={`Here goes the message`}
					rows={`3`}
				/>
				<label htmlFor="captcha" className="form-label">
					Captcha: 3+2?
				</label>
				<input
					id="captcha"
					name="captcha"
					defaultValue=""
					type="number"
					className="form-control"
					required
					placeholder="0"
				/>
				{error && (
					<div
						className="alert alert-danger py-2 px-3 mt-3 mb-0 small"
						role="alert"
					>
						{error}
					</div>
				)}
			</div>
			<div className="card-footer">
				<FormButtons pending={isSubmitting} />
			</div>
		</form>
	);
};

export default ContactForm;
