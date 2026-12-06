"use client";
import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import Image from "next/image";
import { Modal } from "react-bootstrap";
import Webcam from "react-webcam";
import UseProgress from "@/components/global/useprogress";
import FormButtons from "@/components/global/formbuttons";
import { useIsMounted } from "@/components/global/filemanagerui";
import {
	actionMessage,
	shakeElement,
} from "@/components/global/actionfeedback";
import { getAuthTokenOnServer } from "@/helpers/setTokenOnServer";
import {
	isFailure,
	safeFetch,
	uploadFileToServer,
	uploaderFields,
} from "@/helpers/filemanagerhelpers";
import PictureEditor, {
	loadPictureImage,
	normalizePictureEdit,
	renderPicture,
} from "@/components/auth/pictureeditor";

const NFA_AVATAR_SIZE = 800;

const videoConstraints = {
	facingMode: "user",
	width: { ideal: 1920 },
	height: { ideal: 1080 },
};

const CAMERA_ERRORS = {
	NotAllowedError:
		"Camera access is blocked. Allow it in your browser's site settings, then try again.",
	NotFoundError: "No camera was found on this device.",
	NotReadableError:
		"Your camera is busy in another app. Close that app, then try again.",
};

const cameraErrorMessage = (err) =>
	CAMERA_ERRORS[err?.name] ||
	(typeof err === "string"
		? "This browser can't open a camera on this page."
		: "Your camera could not be started. Please try again.");

const UploadPictureForm = ({ object = {}, nfaAvatar = null }) => {
	const router = useRouter();
	const titleId = useId();
	const fileurl =
		nfaAvatar?.location?.secure_location ||
		`https://static.vecteezy.com/system/resources/previews/005/337/799/original/icon-image-not-found-free-vector.jpg`;
	const [uploadPercentage, setUploadPercentage] = useState(0);
	const [cameraModal, setCameraModal] = useState(false);
	const [cameraReady, setCameraReady] = useState(false);
	const [cameraError, setCameraError] = useState("");
	const [capture, setCapture] = useState(null);
	const [edit, setEdit] = useState(normalizePictureEdit);
	const [editorStatus, setEditorStatus] = useState("loading");
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [error, setError] = useState("");

	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);
	const webcamRef = useRef(null);
	const shotRef = useRef(0);

	useEffect(() => {
		if (!capture) return;
		const { url } = capture;
		return () => URL.revokeObjectURL(url);
	}, [capture]);

	useEffect(
		() => () => {
			shotRef.current += 1;
		},
		[],
	);

	const startCamera = () => {
		setCameraReady(false);
		setCameraError("");
	};

	const resetForm = () => {
		setCapture(null);
		setEdit(normalizePictureEdit());
		setUploadPercentage(0);
		setError("");
	};

	const openCamera = () => {
		resetForm();
		startCamera();
		setCameraModal(true);
	};

	const closeCamera = () => {
		if (isSubmitting) return;
		shotRef.current += 1;
		setCameraModal(false);
	};

	const takePhoto = async () => {
		const canvas = webcamRef.current?.getCanvas();
		if (!canvas) {
			setError("The camera is still starting. Please try again in a moment.");
			return;
		}
		const shot = ++shotRef.current;
		const blob = await new Promise((resolve) =>
			canvas.toBlob(resolve, "image/jpeg", 0.92),
		);
		if (shot !== shotRef.current) return;
		if (!blob) {
			setError("The photo could not be taken. Please try again.");
			return;
		}
		const file = new File([blob], "camera-photo.jpg", { type: "image/jpeg" });
		setError("");
		setEdit(normalizePictureEdit());
		setEditorStatus("loading");
		setCapture({ url: URL.createObjectURL(file), file });
	};

	const retakePhoto = () => {
		setCapture(null);
		setUploadPercentage(0);
		setError("");
		startCamera();
	};

	const resetAdjustments = (e) => {
		if (submittingRef.current) {
			e.preventDefault();
			return;
		}
		setEdit(normalizePictureEdit());
		setError("");
	};

	const upgradeAvatar = async (e) => {
		e.preventDefault();
		if (!capture || editorStatus !== "ready" || submittingRef.current) return;
		const form = e.target;
		submittingRef.current = true;
		setIsSubmitting(true);
		setError("");
		setUploadPercentage(0);
		let picture;
		try {
			picture = await loadPictureImage(capture.url);
			const photo = await renderPicture(picture.image, edit, {
				width: NFA_AVATAR_SIZE,
				height: NFA_AVATAR_SIZE,
				name: "nfa-avatar",
			});

			const token = await getAuthTokenOnServer();
			const { res } = uploadFileToServer({
				blob: photo.blob,
				filename: photo.filename,
				token,
				fields: {
					...uploaderFields(object),
					onModel: "User",
					album: "profile-nfa-avatars",
				},
				onProgress: setUploadPercentage,
			});
			const { file } = await res;
			if (!file?.data?._id) {
				throw new Error("The upload finished but no file came back");
			}

			const saved = await safeFetch(
				`/noadmin/users/${object?.data?._id}/updatenfaavatar`,
				"PUT",
				"no-cache",
				{ nfa_avatar: file.data._id },
			);
			if (isFailure(saved)) {
				throw new Error(
					actionMessage(saved, "The NFA avatar could not be saved"),
				);
			}
			if (!isMountedRef.current) return;

			toast.success("NFA Avatar uploaded");
			setCameraModal(false);
			router.refresh();
		} catch (err) {
			if (!isMountedRef.current) return;
			setError(err?.message || "Something went wrong during upload");
			shakeElement(form.closest(".modal-content") || form);
		} finally {
			submittingRef.current = false;
			picture?.release();
			setIsSubmitting(false);
		}
	};

	return (
		<>
			<div className="card-body">
				<div className="align-content-center d-flex justify-content-center mb-3">
					<Image
						src={fileurl}
						alt="Current NFA profile picture"
						width="150"
						height="150"
						style={{
							width: "150px",
							height: "150px",
							objectFit: "cover",
						}}
						priority={true}
						className="img-thumbnail rounded-circle"
					/>
				</div>
				<button
					className="btn btn-secondary btn-sm w-100"
					type="button"
					onClick={openCamera}
				>
					<i aria-hidden className="fa-solid fa-camera me-1 align-middle" />
					Open camera
				</button>
			</div>
			<Modal
				show={cameraModal}
				onHide={closeCamera}
				onExited={resetForm}
				size="xl"
				backdrop={false}
				animation={true}
				aria-labelledby={titleId}
			>
				<form
					onSubmit={upgradeAvatar}
					onReset={resetAdjustments}
					aria-busy={isSubmitting}
				>
					<Modal.Header>
						<Modal.Title id={titleId}>
							{capture ? "Adjust the photo" : "Smile!"}
						</Modal.Title>
					</Modal.Header>
					<Modal.Body>
						{capture ? (
							<PictureEditor
								src={capture.url}
								alt="New NFA profile picture"
								label="NFA profile picture"
								aspectRatio={1}
								maxWidth={320}
								value={edit}
								onChange={setEdit}
								onStatusChange={setEditorStatus}
								disabled={isSubmitting}
							/>
						) : cameraError ? (
							<div
								className="alert alert-danger d-flex flex-wrap align-items-center justify-content-between gap-2 mb-0"
								role="alert"
							>
								<span>{cameraError}</span>
								<button
									type="button"
									className="btn btn-outline-danger btn-sm"
									onClick={startCamera}
								>
									Try again
								</button>
							</div>
						) : cameraModal ? (
							<div
								className="position-relative overflow-hidden rounded bg-dark"
								style={cameraReady ? undefined : { aspectRatio: "16 / 9" }}
							>
								<Webcam
									audio={false}
									forceScreenshotSourceSize={true}
									imageSmoothing={true}
									mirrored={false}
									onLoadedData={() => setCameraReady(true)}
									onUserMediaError={(err) =>
										setCameraError(cameraErrorMessage(err))
									}
									videoConstraints={videoConstraints}
									className="d-block"
									style={{ maxWidth: "100%", width: "100%" }}
									ref={webcamRef}
								/>
								{cameraReady ? null : (
									<div className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center text-light">
										<span className="spinner-border" role="status">
											<span className="visually-hidden">
												Starting the camera
											</span>
										</span>
									</div>
								)}
							</div>
						) : null}
						{error && (
							<div
								className="alert alert-danger py-2 px-3 mt-3 mb-0 small"
								role="alert"
							>
								{error}
							</div>
						)}
						<hr />
						<UseProgress percentage={uploadPercentage} />
					</Modal.Body>
					<Modal.Footer>
						<button
							className="btn btn-secondary btn-sm"
							type="button"
							onClick={closeCamera}
							disabled={isSubmitting}
						>
							Close
						</button>
						{capture ? (
							<>
								<button
									className="btn btn-secondary btn-sm"
									type="button"
									onClick={retakePhoto}
									disabled={isSubmitting}
								>
									<i
										aria-hidden
										className="fa-solid fa-rotate-left me-1 align-middle"
									/>
									Retake
								</button>
								<FormButtons
									classList=""
									pending={isSubmitting}
									disabled={editorStatus !== "ready"}
								/>
							</>
						) : (
							<button
								className="btn btn-primary btn-sm"
								type="button"
								onClick={takePhoto}
								disabled={!cameraReady || Boolean(cameraError)}
							>
								<i
									aria-hidden
									className="fa-solid fa-camera me-1 align-middle"
								/>
								Take photo
							</button>
						)}
					</Modal.Footer>
				</form>
			</Modal>
		</>
	);
};

export default UploadPictureForm;
