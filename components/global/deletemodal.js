"use client";
import { useId, useState } from "react";
import Button from "react-bootstrap/Button";
import Modal from "react-bootstrap/Modal";
import { useConfirmAction } from "@/components/global/actionfeedback";
import ForceDeleteSwitch, {
	asksForForce,
} from "@/components/global/forcedeleteswitch";

const DeleteModal = ({
	id = null,
	sId = null,
	location = ``,
	as = `button`,
	size = `sm`,
	classStr = ``,
	action = () => {},
	action2 = () => {},
	objects = [],
	setObjects = () => {},
	setTotalResults = () => {},
	displayText = true,
	itemTitle = ``,
	disabled = false,
	onDeleted = () => {},
	allowForce = true,
}) => {
	const titleId = useId();
	const [force, setForce] = useState(false);

	const runFollowUp = () => {
		if (typeof action2 !== `function`) return;
		try {
			Promise.resolve(action2(location)).catch((err) => console.error(err));
		} catch (err) {
			console.error(err);
		}
	};

	const { show, pending, error, bodyRef, open, close, confirm, handleExited } =
		useConfirmAction({
			action: () => action(id, sId, { force: allowForce && force }),
			failText: "Could not delete it. Please try again.",
			onSuccess: () => {
				runFollowUp();
				const removedId = sId || id;
				setObjects(objects?.filter((object) => object._id !== removedId));
				setTotalResults(objects?.length - 1);
			},
			onDone: onDeleted,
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
			<Button
				variant={`danger`}
				size={size}
				onClick={openModal}
				data-target={`deleteModal#${id}`}
				as={as}
				className={classStr}
				disabled={disabled}
			>
				{displayText ? (
					"Delete"
				) : (
					<i className={`fas fa-trash-alt`} aria-hidden />
				)}
			</Button>
			<Modal
				show={show}
				onHide={close}
				onExited={handleModalExited}
				backdrop={pending ? "static" : true}
				keyboard={!pending}
				animation={true}
				size={`sm`}
				id={`deleteModal#${id}`}
				aria-labelledby={titleId}
			>
				<Modal.Header closeButton>
					<div className="modal-title h4" id={titleId}>
						Are you sure?
					</div>
				</Modal.Header>
				<div className="modal-body" ref={bodyRef}>
					{itemTitle ? (
						<>
							<strong>{itemTitle}</strong> will be deleted permanently.
						</>
					) : (
						id
					)}
					{allowForce && (
						<ForceDeleteSwitch
							checked={force}
							onChange={setForce}
							disabled={pending}
							help="Detaches it from every document that still references it, then deletes it."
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

export default DeleteModal;
