"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { isFailure, safeFetch, toMention } from "@/helpers/filemanagerhelpers";
import MyTextArea from "@/components/global/myfinaltextarea";
import FormButtons from "@/components/global/formbuttons";
import { useIsMounted } from "@/components/global/filemanagerui";
import {
	actionMessage,
	shakeElement,
} from "@/components/global/actionfeedback";

const UpdateChangelogForm = ({ token = {}, auth = {}, object = {} }) => {
	const router = useRouter();

	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLeaving, startLeaving] = useTransition();
	const [error, setError] = useState("");

	const upgradeChangelog = async (e) => {
		e.preventDefault();
		if (submittingRef.current) return;
		const form = e.target;
		const formData = new FormData(form);

		const text = formData.get("text") || "";
		const mentions = JSON.parse(formData.get("text_users") || "[]");
		const tags = JSON.parse(formData.get("text_hashtags") || "[]");

		const bodyUnchanged = text === (object?.data?.text || "");

		const rawFormData = {
			title: formData.get("title"),
			text: formData.get("text"),
			mentions:
				bodyUnchanged && !mentions.length
					? (object?.data?.mentions || []).map(toMention)
					: mentions,
			tags: bodyUnchanged && !tags.length ? object?.data?.tags || [] : tags,
			status: formData.get("status"),
			postType: formData.getAll("postType"),
			version: formData.get("version"),
			project: formData.get("project"),
		};

		submittingRef.current = true;
		setIsSubmitting(true);
		setError("");

		const res = await safeFetch(
			`/noadmin/changelogs/${object?.data?._id}`,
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
			setError(actionMessage(res, "Could not update the changelog"));
			shakeElement(form);
			return;
		}
		startLeaving(() => router.push(`/noadmin/changelogs`));
	};

	return (
		<form
			key={object?.data?._id}
			className="row"
			onSubmit={upgradeChangelog}
			onReset={() => setError("")}
		>
			<div className="col">
				<label htmlFor="title" className="form-label">
					Title
				</label>
				<input
					id="title"
					name="title"
					defaultValue={object?.data?.title}
					type="text"
					className="form-control mb-3"
					required
					placeholder="Untitled"
				/>
				<label htmlFor="text" className="form-label">
					Text
				</label>
				<MyTextArea
					auth={auth}
					token={token}
					id="text"
					name="text"
					defaultValue={object?.data?.text}
					onModel="Changelog"
					advancedTextEditor={true}
					customPlaceholder="Type something..."
					charactersLimit={99999}
					isRequired={true}
				/>
				<label htmlFor="version" className="form-label">
					Version
				</label>
				<input
					id="version"
					name="version"
					defaultValue={object?.data?.version}
					type="text"
					className="form-control mb-3"
					required
					placeholder="1.0.0"
				/>
				<div className="row">
					<div className="col">
						<label htmlFor="postType" className="form-label">
							Post type
						</label>
						<select
							id="postType"
							name="postType"
							defaultValue={
								Array.isArray(object?.data?.postType)
									? object.data.postType
									: [object?.data?.postType]
							}
							className="form-select"
							multiple
						>
							<option value={`bug`}>Bug</option>
							<option value={`dependencies`}>Dependencies</option>
							<option value={`duplicate`}>Duplicate</option>
							<option value={`enhancement`}>Enhancement</option>
							<option value={`help`}>Help</option>
							<option value={`invalid`}>Invalid</option>
							<option value={`question`}>Question</option>
							<option value={`wontfix`}>Wontfix</option>
						</select>
					</div>
					<div className="col">
						<label htmlFor="project" className="form-label">
							Project
						</label>
						<select
							id="project"
							name="project"
							defaultValue={object?.data?.project}
							className="form-select"
						>
							<option value={`all`}>All</option>
							<option value={`personal`}>Personal</option>
							<option value={`armedcodellc`}>Armed Code, LLC</option>
							<option value={`armedcodellc-entertainment`}>
								Armed Code, LLC - Entertainment
							</option>
							<option value={`armedcodellc-smartpresentation`}>
								Armed Code, LLC - Smart Presentation
							</option>
							<option value={`anonymous-secrets-app`}>
								Anonymous Secrets App
							</option>
							<option value={`play-it-now-app`}>Play It Now App</option>
						</select>
					</div>
				</div>
				<label htmlFor="status" className="form-label">
					Status
				</label>
				<select
					id="status"
					name="status"
					defaultValue={object?.data?.status}
					className="form-select"
				>
					<option value={`draft`}>Draft</option>
					<option value={`published`}>Published</option>
					<option value={`trash`}>Trash</option>
				</select>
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

export default UpdateChangelogForm;
