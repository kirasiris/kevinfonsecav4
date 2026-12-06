"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { isFailure, safeFetch } from "@/helpers/filemanagerhelpers";
import AdminSidebar from "@/components/noadmin/myfinaladminsidebar";
import MyTextArea from "@/components/global/myfinaltextarea";
import FormButtons from "@/components/global/formbuttons";
import { useIsMounted } from "@/components/global/filemanagerui";
import {
	actionMessage,
	shakeElement,
} from "@/components/global/actionfeedback";

const CreateMembershipForm = ({ token = {}, auth = {} }) => {
	const router = useRouter();
	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLeaving, startLeaving] = useTransition();
	const [error, setError] = useState("");

	const addMembership = async (e) => {
		e.preventDefault();
		if (submittingRef.current) return;
		const form = e.target;
		const formData = new FormData(form);

		const rawFormData = {
			title: formData.get("title"),
			text: formData.get("text"),
			mentions: JSON.parse(formData.get("text_users") || "[]"),
			tags: JSON.parse(formData.get("text_hashtags") || "[]"),
			recurring: {
				interval: formData.get("interval"),
				interval_count: formData.get("interval_count"),
			},
			isFree: formData.get("isFree"),
			price: formData.get("price"),
			active: formData.get("active"), // Needed for Stripe
			tax_behavior: formData.get("tax_behavior"),
			statement_descriptor: formData.get("statement_descriptor"),
			url: formData.get("url"),
			status: formData.get("status"),
			custom_membership: formData.get("custom_membership"),
			project: formData.get("project"),
			postType: formData.get("postType"),
			numberOfRequests: formData.get("numberOfRequests"),
		};

		submittingRef.current = true;
		setIsSubmitting(true);
		setError("");

		const res = await safeFetch(
			`/noadmin/stripe/memberships`,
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
			setError(actionMessage(res, "Could not create the membership"));
			shakeElement(form);
			return;
		}
		toast.success(`Membership created`);
		startLeaving(() => router.push(`/nfabusiness/memberships`));
	};

	return (
		<form className="row" onSubmit={addMembership} onReset={() => setError("")}>
			<div className="col">
				<label htmlFor="title" className="form-label">
					Title
				</label>
				<input
					id="title"
					name="title"
					defaultValue="Untitled"
					type="text"
					className="form-control mb-3"
					placeholder=""
				/>
				<label htmlFor="text" className="form-label">
					Text
				</label>
				<MyTextArea
					auth={auth}
					token={token}
					id="text"
					name="text"
					defaultValue="No description..."
					onModel="Membership"
					advancedTextEditor={false}
					customPlaceholder="No description"
					charactersLimit={9999}
					isRequired={true}
				/>
				<div className="row">
					<div className="col">
						<label htmlFor="isFree" className="form-label">
							Is it free?
						</label>
						<select
							id="isFree"
							name="isFree"
							defaultValue={true}
							className="form-select mb-3"
						>
							<option value={true}>Yes</option>
							<option value={false}>No</option>
						</select>
					</div>
					<div className="col">
						<label htmlFor="price" className="form-label">
							Price
						</label>
						<input
							id="price"
							name="price"
							defaultValue="0"
							type="text"
							className="form-control mb-3"
							placeholder="$10.00 or $10 or 10"
						/>
					</div>
					<div className="col">
						<label htmlFor="interval_count" className="form-label">
							Charge Every
						</label>
						<input
							id="interval_count"
							name="interval_count"
							defaultValue="1"
							type="number"
							className="form-control mb-3"
							min="1"
							placeholder="1"
						/>
					</div>
					<div className="col">
						<label htmlFor="interval" className="form-label">
							Interval
						</label>
						<select
							id="interval"
							name="interval"
							defaultValue="month"
							className="form-select mb-3"
						>
							<option value={"day"}>Day</option>
							<option value={"week"}>Week</option>
							<option value={"month"}>Month</option>
							<option value={"year"}>Year</option>
						</select>
					</div>
				</div>
				<div className="row">
					<div className="col">
						<label htmlFor="tax_behavior" className="form-label">
							Tax Behavior (Include taxes on final price?)
						</label>
						<select
							id="tax_behavior"
							name="tax_behavior"
							defaultValue="exclusive"
							className="form-select mb-3"
						>
							<option value="exclusive">Exclusive</option>
							<option value="inclusive">Inclusive</option>
							<option value="unspecified">Unspecified</option>
						</select>
					</div>
					<div className="col">
						<label htmlFor="statement_descriptor" className="form-label">
							Statement Descriptor (22 characters. max)
						</label>
						<select
							id="statement_descriptor"
							name="statement_descriptor"
							defaultValue="MONTHLY MEMBRSHP"
							className="form-select mb-3"
							placeholder="This is what will appear in the user's bank statement account"
						>
							<option value={"DAILY MEMBRSHP"}>
								DAILY ARMED CODE, LLC MEMBERSHIP
							</option>
							<option value={"BIWEEKLY MEMBRSHP"}>
								BI-WEEKLY ARMED CODE, LLC MEMBERSHIP
							</option>
							<option value={"MONTHLY MEMBRSHP"}>
								MONTHLY ARMED CODE, LLC MEMBERSHIP
							</option>
							<option value={"YEARLY MEMBRSHP"}>
								YEARLY ARMED CODE, LLC MEMBERSHIP
							</option>
						</select>
					</div>
				</div>
				<div className="row">
					<div className="col">
						<label htmlFor="url" className="form-label">
							Url of the Product Offered
						</label>
						<input
							id="url"
							name="url"
							defaultValue=""
							type="text"
							className="form-control mb-3"
							required
							placeholder=""
						/>
					</div>
					<div className="col">
						<label htmlFor="active" className="form-label">
							Active on Stripe
						</label>
						<select
							id="active"
							name="active"
							defaultValue={false}
							className="form-select mb-3"
						>
							<option value={true}>Yes</option>
							<option value={false}>No</option>
						</select>
					</div>
					<div className="col">
						<label htmlFor="custom_membership" className="form-label">
							Custom Plan?
						</label>
						<select
							id="custom_membership"
							name="custom_membership"
							defaultValue={false}
							className="form-select mb-3"
						>
							<option value={true}>Yes</option>
							<option value={false}>No</option>
						</select>
					</div>
				</div>
				<div className="row">
					<div className="col">
						<label htmlFor="project" className="form-label">
							Project
						</label>
						<select
							id="project"
							name="project"
							defaultValue="all"
							className="form-select mb-3"
						>
							<option value={"all"}>All</option>
							<option value={"personal"}>Personal</option>
							<option value={"armedcodellc"}>Armed Code, LLC</option>
							<option value={`anonymous-secrets-app`}>Anonymous Secrets</option>
							<option value={`play-it-now-app`}>Play It Now</option>
						</select>
					</div>
					<div className="col">
						<label htmlFor="postType" className="form-label">
							Membership type
						</label>
						<select
							id="postType"
							name="postType"
							defaultValue="all"
							className="form-select mb-3"
						>
							<option value={"regular"}>Regular</option>
							<option value={"api-usage"}>API Usage</option>
						</select>
					</div>
					<div className="col">
						<label htmlFor="numberOfRequests" className="form-label">
							Number of Requests (if membership type is API Usage)
						</label>
						<input
							id="numberOfRequests"
							name="numberOfRequests"
							defaultValue="500"
							type="number"
							className="form-control mb-3"
							placeholder="Please enter integers only (not rounded numbers)"
						/>
					</div>
				</div>
			</div>
			<div className="col-lg-3">
				<AdminSidebar
					displayCategoryField={false}
					displayAvatar={false}
					avatar={undefined}
					avatarFormat={"image"}
					status="draft"
					fullWidth={false}
					password=""
					featured={false}
					commented={false}
					embedding={false}
					category={undefined}
					categories={[]}
					multiple_categories={false}
				/>
				<br />
				{error && (
					<div className="alert alert-danger py-2 px-3 mb-3 small" role="alert">
						{error}
					</div>
				)}
				<FormButtons pending={isSubmitting || isLeaving} />
			</div>
		</form>
	);
};

export default CreateMembershipForm;
