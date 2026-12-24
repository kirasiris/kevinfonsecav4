"use client";
import { useId, useState } from "react";
import Button from "react-bootstrap/Button";
import Modal from "react-bootstrap/Modal";
import { useConfirmAction } from "@/components/global/actionfeedback";

/**
 * Gives one website its own request limit.
 *
 * A token normally spends its developer's plan, which is the membership they
 * bought. This is the exception: a number here applies to this one website,
 * and clearing it hands the token straight back to the plan. Zero is a real
 * answer and means the website may make no calls at all, which is why an
 * empty box and a 0 are kept apart
 */
const TokenLimitModal = ({
	object = {},
	as = "button",
	size = "sm",
	classStr = "",
	disabled = false,
	action = () => {},
	onSettled = () => {},
}) => {
	const titleId = useId();
	const limitId = useId();

	const current =
		object?.requestLimitOverride === null ||
		object?.requestLimitOverride === undefined
			? ""
			: `${object.requestLimitOverride}`;

	const [limit, setLimit] = useState(current);

	// A row that came from the list carries the membership it last spent,
	// a row that came back from an action carries the whole quota
	const plan =
		object?.quota?.plan ||
		(object?.membership?.title
			? {
					title: object.membership.title,
					requestLimit: object.membership.numberOfRequests,
				}
			: null);

	const { show, pending, error, bodyRef, open, close, confirm, handleExited } =
		useConfirmAction({
			action: () =>
				action(object, {
					// An empty box clears the override. The API reads null as
					// "use the plan", never as zero
					requestLimitOverride: limit.trim() === "" ? null : limit.trim(),
				}),
			failText: "Could not save that limit. Please try again.",
			onDone: onSettled,
		});

	return (
		<>
			<Button
				variant="link"
				size={size}
				onClick={open}
				as={as}
				className={classStr}
				disabled={disabled}
			>
				Set&nbsp;Limit
			</Button>
			<Modal
				show={show}
				onHide={close}
				onExited={handleExited}
				backdrop={pending ? "static" : true}
				keyboard={!pending}
				animation={true}
				aria-labelledby={titleId}
			>
				<Modal.Header closeButton>
					<div className="modal-title h5" id={titleId}>
						Requests allowed from {object?.websiteHost}
					</div>
				</Modal.Header>
				<div className="modal-body" ref={bodyRef}>
					<p className="mb-2">
						{plan?.title ? (
							<>
								On&nbsp;<strong>{plan.title}</strong>, which allows&nbsp;
								{plan?.requestLimit ?? 0}&nbsp;per window.
							</>
						) : (
							<>This developer is on the free allowance.</>
						)}
					</p>
					<label htmlFor={limitId} className="form-label">
						Requests per window for this website&nbsp;
						<span className="text-body-secondary">
							(leave empty to use the plan)
						</span>
					</label>
					<input
						id={limitId}
						name="requestLimitOverride"
						type="number"
						min={0}
						step="1"
						className="form-control"
						placeholder={`${plan?.requestLimit ?? 0}`}
						value={limit}
						onChange={(e) => setLimit(e.target.value)}
						disabled={pending}
					/>
					<div className="form-text">
						Used&nbsp;{object?.usage?.windowCount || 0}&nbsp;so far in the
						current window, {object?.usage?.totalRequests || 0}
						&nbsp;since the token was issued.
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
						type="button"
						className="btn btn-primary btn-sm"
						onClick={confirm}
						disabled={pending}
					>
						{pending ? (
							<>
								<span
									className="spinner-border spinner-border-sm me-1"
									aria-hidden="true"
								/>
								Saving...
							</>
						) : error ? (
							"Try again"
						) : (
							"Save"
						)}
					</button>
				</div>
			</Modal>
		</>
	);
};

export default TokenLimitModal;
