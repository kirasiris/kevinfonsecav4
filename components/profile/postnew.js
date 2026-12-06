"use client";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { toast } from "react-toastify";
import { isFailure, safeFetch } from "@/helpers/filemanagerhelpers";
import { useIsMounted } from "@/components/global/filemanagerui";
import {
	actionMessage,
	shakeElement,
} from "@/components/global/actionfeedback";
import UseDropzone from "./post/postdropzone";

const PostNew = ({
	auth = {},
	token = null,
	object = {},
	params = [],
	searchParams = {},
	revalidateUrl = "",
}) => {
	const router = useRouter();
	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLeaving, startLeaving] = useTransition();
	const [error, setError] = useState("");
	const [formKey, setFormKey] = useState(0);
	const [files, setFiles] = useState([]);

	const [postData, setPostData] = useState({
		privacy: "public",
		title: "",
		text: "",
		address: "",
		commented: true,
		status: "published",
	});

	const { privacy, title, text, address } = postData;
	const pending = isSubmitting || isLeaving;

	const resetForm = () => {
		setPostData({
			privacy: "public",
			title: "",
			text: "",
			address: "",
			commented: true,
			status: "published",
		});
		setFiles([]);
		// The inputs only take a defaultValue and the dropzone keeps its own
		// previews, so remounting the form is what empties them.
		setFormKey((key) => key + 1);
	};

	// The dropzone hands back the list it saw when the drop started plus the
	// new uploads, so merge it: files that finished meanwhile stay.
	const addUploadedFiles = ({ files: uploaded = [] }) => {
		setFiles((current) => [
			...new Set([...current, ...uploaded.filter(Boolean)]),
		]);
	};

	const addPost = async (e) => {
		e.preventDefault();
		if (submittingRef.current) return;
		const form = e.target;

		submittingRef.current = true;
		setIsSubmitting(true);
		setError("");

		const res = await safeFetch(
			`/protected/posts`,
			"POST",
			"no-cache",
			{
				...postData,
				// The API calls postedto.toString() unconditionally and clears it
				// itself on your own profile, so it always gets the profile's id.
				postedto: params.id,
				subType: searchParams.subType || undefined,
				files: { extras: files.map((id) => ({ id })) },
			},
			undefined,
			false,
			false,
		);

		submittingRef.current = false;
		if (!isMountedRef.current) return;
		setIsSubmitting(false);

		if (isFailure(res)) {
			setError(actionMessage(res, "Could not share your post"));
			shakeElement(form);
			return;
		}
		toast.success("Post shared");
		resetForm();
		startLeaving(() =>
			router.push(`${revalidateUrl}&new=${Math.random()}`, { scroll: false }),
		);
	};

	return auth?.data?._id !== undefined ? (
		<form key={formKey} onSubmit={addPost}>
			<div className="card">
				<div className="card-header">
					<div className="float-start">
						<Link
							href={{
								pathname: `/profile/${object?.data?._id}/${object?.data?.username}`,
								query: {
									page: 1,
									limit: 100,
									sort: `-createdAt`,
								},
							}}
						>
							<Image
								src={
									object?.data?.files?.avatar?.location.secure_location ||
									`https://picsum.photos/48/48?blur`
								}
								className="rounded-5"
								alt={`${object?.data?.username}'s avatar`}
								width={48}
								height={48}
								style={{
									objectFit: "cover",
								}}
							/>
						</Link>
					</div>
					<Link
						href={{
							pathname: `/profile/${object?.data?._id}/${object?.data?.username}`,
							query: {
								page: 1,
								limit: 100,
								sort: `-createdAt`,
							},
						}}
					>
						{object?.data?.username}
					</Link>
					<div className="float-end">
						<select
							id="privacy"
							name="privacy"
							className="form-control"
							aria-label="Who can see this post"
							defaultValue={privacy}
							onChange={(e) => {
								setPostData({
									...postData,
									privacy: e.target.value,
								});
							}}
						>
							<option value="only-me">Only me</option>
							<option value="public">Everyone can see</option>
							<option value="following">People I follow</option>
							<option value="followers">People following me</option>
							<option value="anonymous">Anonymous</option>
						</select>
					</div>
				</div>
				<div className="card-body">
					<input
						id="title"
						name="title"
						defaultValue={title}
						onChange={(e) => {
							setPostData({
								...postData,
								title: e.target.value,
							});
						}}
						type="text"
						className="form-control mb-3"
						placeholder="Untitled"
						aria-label="Title"
					/>
					<textarea
						id="text"
						name="text"
						className="form-control"
						aria-label="Post text"
						rows="5"
						placeholder="Share something new. Now with #hashtags support, YAY!!!"
						defaultValue={text}
						onChange={(e) => {
							setPostData({
								...postData,
								text: e.target.value,
							});
						}}
					/>
					{searchParams.subType === "photos" && (
						<UseDropzone
							auth={auth}
							token={token}
							accepted={{ "image/*": [".png", ".jpeg", ".jpg"] }}
							id="file"
							name="file"
							multipleFiles={true}
							onModel="User"
							object={object?.data}
							objectData={{ files }}
							setObjectData={addUploadedFiles}
						/>
					)}
					{searchParams.subType === "videos" && (
						<UseDropzone
							auth={auth}
							token={token}
							accepted={{ "video/*": [".mp4", ".avi"] }}
							id="file"
							name="file"
							multipleFiles={false}
							onModel="User"
							object={object?.data}
							objectData={{ files }}
							setObjectData={addUploadedFiles}
						/>
					)}
					{searchParams.subType === "audios" && <>Audios</>}
					{searchParams.subType === "files" && <>Files</>}
					{searchParams.subType === "maps" && (
						<input
							id="address"
							name="address"
							defaultValue={address}
							onChange={(e) => {
								setPostData({
									...postData,
									address: e.target.value,
								});
							}}
							type="text"
							className="form-control mt-3"
							placeholder="Enter address"
							aria-label="Address"
						/>
					)}
				</div>
				<div className="card-footer">
					{error && (
						<div
							className="alert alert-danger py-2 px-3 mb-2 small"
							role="alert"
						>
							{error}
						</div>
					)}
					<button
						type="submit"
						className="btn btn-secondary btn-sm"
						aria-disabled={pending || !title || !text}
						disabled={pending || !title || !text}
					>
						{pending ? "Processing..." : "Submit"}
					</button>
				</div>
			</div>
		</form>
	) : (
		<>
			<div className="card">
				<div className="card-header">Sorry! :/</div>
				<div className="card-body">
					<div className="d-flex user-timeline-nothing-found">
						<div className="m-auto text-center">
							<Link
								href={{
									pathname: `/auth/login`,
									query: {
										returnpage: `/profile/${object?.data?._id}/${object?.data?.username}?page=1&limit=100&sort=-createdAt`,
									},
								}}
								className="btn btn-secondary btn-sm"
							>
								Login to Post
							</Link>
						</div>
					</div>
				</div>
			</div>
		</>
	);
};

export default PostNew;
