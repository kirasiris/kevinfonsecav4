"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Form } from "react-bootstrap";
import Modal from "react-bootstrap/Modal";
import ShareButtons from "@/components/global/sharebuttons";

const ExportModal = ({
	object = {},
	linkToShare = process.env.NEXT_PUBLIC_WEBSITE_URL,
	iconSize = "45",
}) => {
	const [showExportModal, setShowExportModal] = useState(false);
	const [copiedUrl, setCopiedUrl] = useState(false);
	const [copiedEmbed, setCopiedEmbed] = useState(false);
	const timeoutRef = useRef(null);

	useEffect(() => {
		return () => {
			if (timeoutRef.current) {
				clearTimeout(timeoutRef.current);
			}
		};
	}, []);

	useEffect(() => {
		if (!showExportModal) {
			setCopiedUrl(false);
			setCopiedEmbed(false);
		}
	}, [showExportModal]);

	const copyToClipboard = useCallback((text, type) => {
		navigator.clipboard.writeText(text);
		if (timeoutRef.current) clearTimeout(timeoutRef.current);
		if (type === "url") {
			setCopiedUrl(true);
			timeoutRef.current = setTimeout(() => setCopiedUrl(false), 2000);
		} else {
			setCopiedEmbed(true);
			timeoutRef.current = setTimeout(() => setCopiedEmbed(false), 2000);
		}
	}, []);

	// if (!showExportModal) {
	// 	return null;
	// }

	const presentationUrl = `${process.env.NEXT_PUBLIC_WEBSITE_URL}${linkToShare}`;
	const embedCode = `<iframe src="${presentationUrl}" width="100%" height="600" frameborder="0" allowfullscreen></iframe>`;
	const shareTitle = `${process.env.NEXT_PUBLIC_WEBSITE_NAME} - ${object.title || object._id}`;

	return (
		<>
			<button
				className="btn btn-secondary btn-sm d-flex align-items-center gap-1"
				type="button"
				onClick={() => setShowExportModal(true)}
				id={object._id}
			>
				<i className="fa-solid fa-share-nodes align-middle me-1" aria-hidden />
				Share
			</button>
			<Modal
				id={object._id}
				show={showExportModal}
				onHide={() => setShowExportModal(!showExportModal)}
				size={`xl`}
				backdrop={true}
				animation={true}
			>
				<Modal.Header closeButton>
					<div className="modal-title h4">
						Export&nbsp;-&nbsp;{object?.title || "Object"}
					</div>
				</Modal.Header>
				<div className="modal-body">
					<div className="input-group">
						<Form.Control readOnly disabled value={presentationUrl} />
						<button
							className={`btn ${copiedUrl ? "btn-success" : "btn-outline-secondary"}`}
							onClick={() => copyToClipboard(presentationUrl, "url")}
						>
							{copiedUrl ? "Copied!" : "Copy"}
						</button>
					</div>
					<hr />
					<div className="input-group">
						<Form.Control
							readOnly
							disabled
							value={embedCode}
							className="text-bg-dark"
						/>
						<button
							className={`btn btn-sm ${copiedEmbed ? "btn-success" : "btn-outline-secondary"}`}
							onClick={() => copyToClipboard(embedCode, "embed")}
						>
							{copiedEmbed ? "Copied!" : "Copy"}
						</button>
					</div>
					<hr />
					<ShareButtons
						url={presentationUrl}
						title={shareTitle}
						text={object?.text}
						media={object?.files?.avatar?.location?.secure_location}
						size={iconSize}
					/>
				</div>
			</Modal>
		</>
	);
};

export default ExportModal;
