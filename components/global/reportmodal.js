"use client";
import { useId, useRef, useState } from "react";
import Modal from "react-bootstrap/Modal";
import { toast } from "react-toastify";
import { isFailure, safeFetch } from "@/helpers/filemanagerhelpers";
import { useIsMounted } from "@/components/global/filemanagerui";
import {
	actionMessage,
	shakeElement,
} from "@/components/global/actionfeedback";
import MyTextArea from "@/components/global/myfinaltextarea";

const ReportModal = ({
	resourceId = null,
	postType = undefined,
	onModel = `Blog`,
}) => {
	const fieldId = useId();
	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);
	const [reportModal, setReportModal] = useState(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [error, setError] = useState("");

	const openModal = () => {
		setError("");
		setReportModal(true);
	};

	const closeModal = () => {
		if (!submittingRef.current) setReportModal(false);
	};

	const sendReport = async (e) => {
		e.preventDefault();
		if (submittingRef.current) return;
		const form = e.target;
		const formData = new FormData(form);

		const rawFormData = {
			title: formData.get("title"),
			text: formData.get("text"),
			postType: postType,
			onModel: onModel,
			website: process.env.NEXT_PUBLIC_WEBSITE_NAME,
		};

		submittingRef.current = true;
		setIsSubmitting(true);
		setError("");

		const res = await safeFetch(
			`/global/reports/${resourceId}`,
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
			setError(actionMessage(res, "Could not send the report"));
			shakeElement(form.closest(".modal-content") || form);
			return;
		}
		toast.success("Report sent");
		form.reset();
		setReportModal(false);
	};

	return (
		<>
			<button
				className="btn btn-secondary btn-sm d-flex align-items-center gap-1"
				type="button"
				onClick={openModal}
			>
				<i
					className={`fas fa-exclamation-triangle align-middle me-1`}
					aria-hidden
				/>
				Report Item
			</button>
			<Modal
				show={reportModal}
				onHide={closeModal}
				size="xl"
				backdrop={isSubmitting ? "static" : true}
				keyboard={!isSubmitting}
				animation={true}
				aria-labelledby={`${fieldId}-heading`}
			>
				<form onSubmit={sendReport}>
					<Modal.Header closeButton>
						<div className="modal-title h4" id={`${fieldId}-heading`}>
							Report!
						</div>
					</Modal.Header>
					<div className="modal-body">
						<label htmlFor={`${fieldId}-title`} className="form-label">
							Title
						</label>
						<input
							id={`${fieldId}-title`}
							name="title"
							defaultValue=""
							type="text"
							className="form-control mb-3"
							required
							placeholder="I hate this article!"
						/>
						<label htmlFor={`${fieldId}-text`} className="form-label">
							Text
						</label>
						<MyTextArea
							auth={undefined}
							token={undefined}
							id={`${fieldId}-text`}
							name="text"
							defaultValue=""
							onModel="Blog"
							advancedTextEditor={false}
							customPlaceholder="Text"
							charactersLimit={99999}
							isRequired={true}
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
					<div className="modal-footer">
						<button
							type="button"
							className="btn btn-secondary btn-sm"
							onClick={closeModal}
							disabled={isSubmitting}
						>
							Close
						</button>
						<button
							className="btn btn-secondary btn-sm"
							type="submit"
							aria-disabled={isSubmitting}
							disabled={isSubmitting}
						>
							{isSubmitting ? "Processing..." : "Submit"}
						</button>
					</div>
				</form>
			</Modal>
		</>
	);
};

export default ReportModal;
