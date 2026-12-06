"use client";
import { useId, useState } from "react";
import Modal from "react-bootstrap/Modal";
import { useConfirmAction } from "@/components/global/actionfeedback";
import ForceDeleteSwitch, {
	asksForForce,
} from "@/components/global/forcedeleteswitch";

const DeleteAllModal = ({
	action = () => {},
	classList = "btn-danger",
	text = "Delete all permanently",
	message = "You are about to delete everything from this collection!",
	disabled = false,
	allowForce = true,
}) => {
	const titleId = useId();
	const [force, setForce] = useState(false);

	const { show, pending, error, bodyRef, open, close, confirm, handleExited } =
		useConfirmAction({
			action: () => action({ force: allowForce && force }),
			failText: "Could not delete everything. Please try again.",
		});

	const openModal = () => {
		setForce(false);
		open();
	};

	const handleModalExited = () => {
		setForce(false);
		handleExited();
	};

	return (
		<>
			<button
				className={`btn ${classList} btn-sm`}
				type="button"
				onClick={openModal}
				disabled={disabled}
			>
				{text}
			</button>
			<Modal
				show={show}
				onHide={close}
				onExited={handleModalExited}
				backdrop={pending ? "static" : true}
				keyboard={!pending}
				animation={true}
				size={`sm`}
				aria-labelledby={titleId}
			>
				<Modal.Header closeButton>
					<div className="modal-title h4" id={titleId}>
						Are you sure about this?
					</div>
				</Modal.Header>
				<div className="modal-body" ref={bodyRef}>
					{message}
					{allowForce && (
						<ForceDeleteSwitch
							checked={force}
							onChange={setForce}
							disabled={pending}
							help="Detaches them from every document that still references them, then deletes them."
						/>
					)}
					{error && (
						<div
							className="alert alert-danger py-2 px-3 mt-3 mb-0 small"
							role="alert"
						>
							{error}
							{allowForce && !force && asksForForce(error) && (
								<div className="mt-1">
									Turn on <strong>Force delete</strong>, then try again.
								</div>
							)}
						</div>
					)}
				</div>
				<div className="modal-footer">
					<button
						type="button"
						className="btn btn-secondary btn-sm"
						onClick={close}
						disabled={pending}
					>
						Close
					</button>
					<button
						className="btn btn-primary btn-sm"
						type="submit"
						onClick={confirm}
						disabled={pending}
					>
						{pending ? (
							<>
								<span
									className="spinner-border spinner-border-sm me-1"
									aria-hidden="true"
								/>
								Deleting...
							</>
						) : error ? (
							"Try again"
						) : (
							"Submit"
						)}
					</button>
				</div>
			</Modal>
		</>
	);
};

export default DeleteAllModal;
