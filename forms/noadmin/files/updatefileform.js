"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import Image from "next/image";
import { isFailure, safeFetch } from "@/helpers/filemanagerhelpers";
import MyTextArea from "@/components/global/myfinaltextarea";
import FormButtons from "@/components/global/formbuttons";
import { useIsMounted } from "@/components/global/filemanagerui";
import {
	actionMessage,
	shakeElement,
} from "@/components/global/actionfeedback";

const UpdateFileForm = ({ token = {}, auth = {}, object = {} }) => {
	const router = useRouter();
	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLeaving, startLeaving] = useTransition();
	const [error, setError] = useState("");

	const upgradeFile = async (e) => {
		e.preventDefault();
		if (submittingRef.current) return;
		const form = e.target;
		const formData = new FormData(form);

		const rawFormData = {
			title: formData.get("title"),
			caption: formData.get("caption"),
			altText: formData.get("altText"),
			text: formData.get("text"),
			album: formData.get("album"),
		};

		submittingRef.current = true;
		setIsSubmitting(true);
		setError("");

		const res = await safeFetch(
			`/noadmin/files/${object?.data?._id}`,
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
			setError(actionMessage(res, "Could not update the file"));
			shakeElement(form);
			return;
		}
		toast.success(`File updated`);
		startLeaving(() => router.push(`/noadmin/files`));
	};
	/*
	 *
	 * IMAGE OBJECT
	 *
	 */
	const imgObj = (file = {}) => {
		return (
			<figure title={file?.data?.title}>
				<Image
					src={
						file?.data?.location?.secure_location ||
						`https://static.vecteezy.com/system/resources/previews/005/337/799/original/icon-image-not-found-free-vector.jpg`
					}
					className="img-fluid"
					alt={file?.data?.title || "No alt text"}
					width={`1200`}
					height={`900`}
					style={{
						objectFit: "contain",
					}}
				/>
			</figure>
		);
	};
	/*
	 *
	 * PDF OBJECT
	 *
	 */

	const pdfObj = (file = {}) => {
		return (
			<object
				data={file?.data?.location?.secure_location}
				type={`${file?.data?.format_type}/${file?.data?.format}`}
				width="100%"
				height="100%"
			>
				<p>
					Alternative text - include a link{" "}
					<a href={file?.data?.location?.secure_location}>to the PDF!</a>
				</p>
			</object>
		);
	};
	/*
	 *
	 * VIDEO OBJECT
	 *
	 */
	const vidObj = (file = {}) => {
		return (
			<video title={file?.data?.title} className="ratio" controls>
				<source
					src={file?.data?.location?.secure_location}
					type={`${file?.data?.format_type}/${file?.data?.format}`}
				/>
			</video>
		);
	};
	/*
	 *
	 * AUDIO OBJECT
	 *
	 */
	const audObj = (file = {}) => {
		return (
			<audio
				title={file?.data?.title}
				controls
				style={{
					width: "100%",
					backgroundColor: "#000000",
				}}
			>
				<source
					src={file?.data?.location?.secure_location}
					type={`${file?.data?.format_type}/${file?.data?.format}`}
				/>
			</audio>
		);
	};

	return (
		<form
			key={object?.data?._id}
			className="row"
			onSubmit={upgradeFile}
			onReset={() => setError("")}
		>
			<div className="col-lg-6">
				{object?.data?.format_type === "image" && imgObj(object)}
				{object?.data?.format_type === "application" && pdfObj(object)}
				{object?.data?.format_type === "video" && vidObj(object)}
				{object?.data?.format_type === "audio" && audObj(object)}
			</div>
			<div className="col-lg-6">
				<label htmlFor="file-title" className="form-label">
					Title
				</label>
				<input
					id="file-title"
					name="title"
					defaultValue={object?.data?.title}
					type="text"
					className="form-control mb-3"
					placeholder=""
				/>
				<label htmlFor="file-caption" className="form-label">
					Caption
				</label>
				<MyTextArea
					auth={auth}
					token={token}
					id="file-caption"
					name="caption"
					defaultValue={object?.data?.caption}
					onModel="File"
					advancedTextEditor={false}
					customPlaceholder="No description"
					charactersLimit={99999}
					isRequired={false}
				/>
				<label htmlFor="file-alt-text" className="form-label">
					Alt text
				</label>
				<input
					id="file-alt-text"
					name="altText"
					defaultValue={object?.data?.altText}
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
					defaultValue={object?.data?.text}
					onModel="File"
					advancedTextEditor={false}
					customPlaceholder="No description"
					charactersLimit={99999}
					isRequired={false}
				/>
				<label htmlFor="album" className="form-label">
					Album
				</label>
				<select
					id="album"
					name="album"
					defaultValue={object?.data?.album}
					className="form-select mb-3"
				>
					<option value={`all`}>None</option>
					<option value={`profile-avatars`}>Profile Avatars</option>
					<option value={`profile-covers`}>Profile Covers</option>
					<option value={`profile-nfa-avatars`}>Profile NFA Avatar</option>
					<option value={`posts`}>Posts</option>
					<option value={`atf-files`}>ATF Files</option>
					<option value={`albums`}>Albums</option>
					<option value={`tv-shows`}>TV Shows</option>
					<option value={`products`}>Products, Real Estates & Courses</option>
					<option value={`themes`}>Themes</option>
					<option value={`comments-and-reviews`}>Comments and Reviews</option>
					<option value={`settings`}>Settings</option>
				</select>
				<label htmlFor="objectId" className="form-label">
					Object ID
				</label>
				<input
					id="objectId"
					name="objectId"
					defaultValue={object?.data?._id}
					type="text"
					className="form-control mb-3"
					placeholder=""
					readOnly
					disabled
				/>
				<label htmlFor="file-url" className="form-label">
					URL
				</label>
				<input
					id="file-url"
					name="url"
					defaultValue={object?.data?.location?.secure_location}
					type="text"
					className="form-control mb-3"
					placeholder=""
					readOnly
					disabled
				/>
				<div className="row gap-3">
					<div className="col">
						<label htmlFor="file-name" className="form-label">
							FILE NAME
						</label>
						<input
							id="file-name"
							name="file-name"
							defaultValue={object?.data?.location?.filename}
							type="text"
							className="form-control"
							placeholder=""
							readOnly
							disabled
						/>
						<label htmlFor="file-dimensions" className="form-label">
							DIMENSIONS
						</label>
						<input
							id="file-dimensions"
							name=""
							defaultValue={
								object?.data?.dimensions?.width &&
								object?.data?.dimensions?.height
									? `${object.data.dimensions.width}x${object.data.dimensions.height}`
									: ""
							}
							type="text"
							className="form-control"
							placeholder=""
							readOnly
							disabled
						/>
					</div>
					<div className="col">
						<label htmlFor="file-type" className="form-label">
							FILE TYPE
						</label>
						<input
							id="file-type"
							name=""
							defaultValue={object?.data?.format?.toUpperCase()}
							type="text"
							className="form-control"
							placeholder=""
							readOnly
							disabled
						/>
						<label htmlFor="file-uploadedAt" className="form-label">
							UPLOAD DATE
						</label>
						<input
							id="file-uploadedAt"
							name=""
							defaultValue={object?.data?.createdAt}
							type="text"
							className="form-control"
							placeholder=""
							readOnly
							disabled
						/>
					</div>
				</div>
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

export default UpdateFileForm;
