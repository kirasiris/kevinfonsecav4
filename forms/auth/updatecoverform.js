"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { getAuthTokenOnServer } from "@/helpers/setTokenOnServer";
import {
	isFailure,
	safeFetch,
	uploaderFields,
	uploadInOrder,
} from "@/helpers/filemanagerhelpers";
import UseProgress from "@/components/global/useprogress";
import FormButtons from "@/components/global/formbuttons";
import { useIsMounted } from "@/components/global/filemanagerui";
import {
	actionMessage,
	shakeElement,
} from "@/components/global/actionfeedback";
import PictureEditor, {
	isSamePictureEdit,
	loadPictureImage,
	normalizePictureEdit,
	preparePictureFile,
	readPictureFile,
	renderPicture,
} from "@/components/auth/pictureeditor";

const COVER_WIDTH = 1920;
const COVER_HEIGHT = 768;
const MIN_COVER_WIDTH = 640;
const MIN_COVER_HEIGHT = 256;

const savedCoverOf = (auth) => {
	const edit = auth?.data?.pictureEdits?.cover;
	if (edit?.original?.location?.secure_location) {
		return {
			url: edit.original.location.secure_location,
			originalId: edit.original._id,
			edit: normalizePictureEdit(edit),
			isEdited: true,
		};
	}
	const cover = auth?.data?.files?.cover;
	return {
		url: cover?.location?.secure_location || "",
		originalId: cover?._id || null,
		edit: normalizePictureEdit(),
		isEdited: false,
	};
};

const UpdateCoverForm = ({ auth = {} }) => {
	const router = useRouter();
	const saved = useMemo(() => savedCoverOf(auth), [auth]);

	const [source, setSource] = useState(() => ({
		url: saved.url,
		originalId: saved.originalId,
		file: null,
	}));
	const [edit, setEdit] = useState(saved.edit);
	const [editorStatus, setEditorStatus] = useState("loading");
	const [uploadPercentage, setUploadPercentage] = useState(0);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [error, setError] = useState("");

	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);
	const fileInputRef = useRef(null);
	const selectionRef = useRef(0);

	useEffect(() => {
		if (!source.url.startsWith("blob:")) return;
		const url = source.url;
		return () => URL.revokeObjectURL(url);
	}, [source.url]);

	useEffect(
		() => () => {
			selectionRef.current += 1;
		},
		[],
	);

	const hasChanges =
		Boolean(source.file) ||
		source.originalId !== saved.originalId ||
		!isSamePictureEdit(edit, saved.edit);
	const canSave =
		editorStatus === "ready" &&
		!isSubmitting &&
		(hasChanges || !saved.isEdited);

	const handleFileChange = async (e) => {
		const input = e.currentTarget;
		const file = input.files?.[0];
		if (!file) return;
		const selection = ++selectionRef.current;
		setError("");
		try {
			const picture = await readPictureFile(file, {
				minWidth: MIN_COVER_WIDTH,
				minHeight: MIN_COVER_HEIGHT,
			});
			if (selection !== selectionRef.current) {
				URL.revokeObjectURL(picture.url);
				return;
			}
			setSource({ url: picture.url, originalId: null, file });
			setEdit(normalizePictureEdit());
		} catch (err) {
			if (selection !== selectionRef.current) return;
			input.value = "";
			setError(err.message);
		}
	};

	const upgradeCover = async (e) => {
		e.preventDefault();
		if (!canSave || submittingRef.current) return;
		const form = e.target;
		submittingRef.current = true;
		selectionRef.current += 1;
		setIsSubmitting(true);
		setError("");
		setUploadPercentage(0);
		let picture;
		try {
			picture = await loadPictureImage(source.url);
			const settings = normalizePictureEdit(edit);
			const cover = await renderPicture(picture.image, settings, {
				width: COVER_WIDTH,
				height: COVER_HEIGHT,
				name: "cover",
			});
			const original = source.file
				? await preparePictureFile(source.file, picture.image)
				: null;

			const token = await getAuthTokenOnServer();
			const stored = await uploadInOrder(
				[
					...(original ? [{ ...original, album: "all" }] : []),
					{ ...cover, album: "profile-covers" },
				],
				token,
				{ ...uploaderFields(auth), onModel: "User" },
				setUploadPercentage,
			);
			const originalId = original ? stored[0]._id : source.originalId;

			const res = await safeFetch(`/auth/updatecover`, "PUT", "no-cache", {
				cover: stored.at(-1)._id,
				edit: { ...settings, original: originalId },
			});
			if (isFailure(res)) {
				throw new Error(actionMessage(res, "Your cover could not be saved"));
			}
			if (!isMountedRef.current) return;

			setSource((current) => ({ ...current, originalId, file: null }));
			if (fileInputRef.current) fileInputRef.current.value = "";
			toast.success("Cover updated");
			router.refresh();
		} catch (err) {
			if (!isMountedRef.current) return;
			setError(err?.message || "Something went wrong during upload");
			shakeElement(form);
		} finally {
			submittingRef.current = false;
			picture?.release();
			setIsSubmitting(false);
		}
	};

	const resetCover = (e) => {
		if (submittingRef.current) {
			e.preventDefault();
			return;
		}
		selectionRef.current += 1;
		setSource({ url: saved.url, originalId: saved.originalId, file: null });
		setEdit(saved.edit);
		setError("");
	};

	return (
		<div className="card-body">
			<form
				onSubmit={upgradeCover}
				onReset={resetCover}
				aria-busy={isSubmitting}
			>
				<PictureEditor
					src={source.url}
					alt={`${auth?.data?.username || "Your"} cover`}
					label="Cover"
					aspectRatio={COVER_WIDTH / COVER_HEIGHT}
					value={edit}
					onChange={setEdit}
					onStatusChange={setEditorStatus}
					disabled={isSubmitting}
				/>
				<label htmlFor="cover" className="form-label">
					Choose a new picture
				</label>
				<input
					ref={fileInputRef}
					id="cover"
					name="file"
					type="file"
					accept="image/*"
					className="form-control mb-1"
					onChange={handleFileChange}
					disabled={isSubmitting}
					aria-describedby="cover-help"
				/>
				<div id="cover-help" className="form-text mb-3">
					JPG, PNG, WebP or GIF of at least {MIN_COVER_WIDTH} ×{" "}
					{MIN_COVER_HEIGHT} px. Big photos are resized before uploading.
				</div>
				{error && (
					<div className="alert alert-danger py-2 px-3 mb-3 small" role="alert">
						{error}
					</div>
				)}
				<UseProgress percentage={uploadPercentage} />
				<div className="d-flex justify-content-between">
					<FormButtons
						classList=""
						pending={isSubmitting}
						disabled={!canSave}
					/>
				</div>
			</form>
		</div>
	);
};

export default UpdateCoverForm;
