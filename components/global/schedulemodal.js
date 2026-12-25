"use client";
import { useId, useState } from "react";
import Button from "react-bootstrap/Button";
import Modal from "react-bootstrap/Modal";
import { useConfirmAction } from "@/components/global/actionfeedback";
import { toLocalInputValue } from "@/helpers/filemanagerhelpers";

const nextHour = () => {
	const date = new Date();
	date.setHours(date.getHours() + 1, 0, 0, 0);
	return date;
};

/**
 * Asks when something should go live, the way WordPress does: the row keeps
 * sitting on the scheduled shelf until the date arrives, and a date that has
 * already gone by publishes it right away (the API backdates it to then).
 *
 * The field is only filled in once the dialog opens, never while the list is
 * rendered on the server, so the viewer's clock can not break hydration
 */
const ScheduleModal = ({
	object = {},
	as = `button`,
	size = `sm`,
	classStr = ``,
	disabled = false,
	scheduling = false,
	action = () => {},
	onScheduled = () => {},
}) => {
	const titleId = useId();
	const inputId = useId();
	const [value, setValue] = useState("");

	const { show, pending, error, bodyRef, open, close, confirm, handleExited } =
		useConfirmAction({
			action: () => {
				const date = value ? new Date(value) : null;

				if (!date || Number.isNaN(date.getTime())) {
					return { status: "error", message: "Please pick a date and a time" };
				}

				return action(object, { scheduledAt: date.toISOString() });
			},
			failText: "Could not schedule it. Please try again.",
			onDone: onScheduled,
		});

	const openModal = () => {
		const saved = object?.scheduledAt
			? toLocalInputValue(object.scheduledAt)
			: "";

		setValue(saved || toLocalInputValue(nextHour()));
		open();
	};

	const chosen = value ? new Date(value) : null;
	const isPast =
		chosen && !Number.isNaN(chosen.getTime()) && chosen <= new Date();

	return (
		<>
			<Button
				variant={`link`}
				size={size}
				onClick={openModal}
				data-target={`scheduleModal#${object?._id}`}
				as={as}
				className={classStr}
				disabled={disabled}
			>
				{scheduling ? <>Scheduling&hellip;</> : <>Schedule&nbsp;It</>}
			</Button>
			<Modal
				show={show}
				onHide={close}
				onExited={handleExited}
				backdrop={pending ? "static" : true}
				keyboard={!pending}
				animation={true}
				size={`sm`}
				id={`scheduleModal#${object?._id}`}
				aria-labelledby={titleId}
			>
				<Modal.Header closeButton>
					<div className="modal-title h5" id={titleId}>
						When should it go live?
					</div>
				</Modal.Header>
				<div className="modal-body" ref={bodyRef}>
					{object?.title && (
						<p className="mb-2">
							<strong>{object.title}</strong>
						</p>
					)}
					<label htmlFor={inputId} className="form-label">
						Date and time
					</label>
					<input
						id={inputId}
						name="scheduledAt"
						type="datetime-local"
						className="form-control"
						value={value}
						onChange={(e) => setValue(e.target.value)}
						disabled={pending}
					/>
					<div className="form-text">
						{isPast
							? "That moment has already gone by, so it gets published right away."
							: "It stays on the scheduled shelf until then."}
					</div>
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
								Scheduling...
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

export default ScheduleModal;
