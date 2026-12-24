"use client";
import { useId, useMemo, useState } from "react";
import Button from "react-bootstrap/Button";
import Modal from "react-bootstrap/Modal";
import { stripeCurrencyFormatter } from "befree-utilities";
import { useConfirmAction } from "@/components/global/actionfeedback";

const centsFrom = (dollars) => Math.round(Number(dollars) * 100);

const unitsLeftOn = (item = {}) =>
	Math.max((item?.quantity || 0) - (item?.refundedQuantity || 0), 0);

/**
 * Sends money back, or turns the request down.
 *
 * The shop is not bound by the buyer's three day window, so there is no clock
 * here. What goes back is one of three things: everything still on the
 * charge, a few lines of it, or a flat amount. Lines are priced by the API
 * from the order itself, so this dialog only ever says which ones and how
 * many; anything over what is left on the charge comes back as an error here
 */
const RefundModal = ({
	object = {},
	mode = "refund",
	as = "button",
	size = "sm",
	classStr = "",
	disabled = false,
	action = () => {},
	onSettled = () => {},
}) => {
	const titleId = useId();
	const amountId = useId();
	const noteId = useId();
	const choiceName = useId();

	const paidInCents = object?.summary?.total?.inCentsFormat || 0;
	const refundedInCents = object?.summary?.refunded?.inCentsFormat || 0;
	const leftInCents = Math.max(0, paidInCents - refundedInCents);

	// Lines with units nobody has sent back yet
	const refundable = useMemo(
		() => (object?.items || []).filter((item) => unitsLeftOn(item) > 0),
		[object?.items],
	);

	const [scope, setScope] = useState("whole");
	const [quantities, setQuantities] = useState({});
	const [amount, setAmount] = useState(() => (leftInCents / 100).toFixed(2));
	const [note, setNote] = useState("");

	const isReject = mode === "reject";

	const chosenFor = (item) => Number(quantities[`${item?._id}`] || 0);

	const chosenLines = refundable
		.filter((item) => chosenFor(item) > 0)
		.map((item) => ({ item: item._id, quantity: chosenFor(item) }));

	// A guide only: the API prices the lines again when the request lands
	const estimateInCents = refundable.reduce(
		(sum, item) => sum + chosenFor(item) * (item?.priceInCents || 0),
		0,
	);

	const bodyForScope = () => {
		if (scope === "items") {
			return { items: chosenLines, reason: note || object?.refund?.reason };
		}

		if (scope === "amount") {
			return {
				amountInCents: centsFrom(amount),
				reason: note || object?.refund?.reason,
			};
		}

		return { reason: note || object?.refund?.reason };
	};

	const nothingChosen = scope === "items" && chosenLines.length === 0;

	const { show, pending, error, bodyRef, open, close, confirm, handleExited } =
		useConfirmAction({
			action: () =>
				isReject ? action(object, { note }) : action(object, bodyForScope()),
			failText: isReject
				? "Could not turn that refund down. Please try again."
				: "Could not refund it. Please try again.",
			onDone: onSettled,
		});

	const setQuantity = (item, value) =>
		setQuantities((current) => ({
			...current,
			[`${item?._id}`]: Math.min(
				Math.max(Number(value) || 0, 0),
				unitsLeftOn(item),
			),
		}));

	return (
		<>
			<Button
				variant={isReject ? "outline-secondary" : "warning"}
				size={size}
				onClick={open}
				as={as}
				className={classStr}
				disabled={disabled}
			>
				{isReject ? <>Reject&nbsp;Refund</> : <>Refund&nbsp;It</>}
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
						{isReject ? "Turn this refund down" : "Refund this order"}
					</div>
				</Modal.Header>
				<div className="modal-body" ref={bodyRef}>
					<p className="mb-2">
						Order&nbsp;<strong>{object?.orderNumber}</strong>
						&nbsp;&middot;&nbsp;paid&nbsp;
						{object?.summary?.total?.inHumanFormat ||
							stripeCurrencyFormatter(paidInCents)}
						{refundedInCents > 0 && (
							<>
								&nbsp;&middot;&nbsp;already&nbsp;back&nbsp;
								{stripeCurrencyFormatter(refundedInCents)}
							</>
						)}
					</p>
					{object?.refund?.reason && (
						<p className="text-body-secondary small">
							The buyer said: {object.refund.reason}
						</p>
					)}
					{!isReject && (
						<>
							{object?.refund?.items?.length > 0 &&
								object?.refund?.status === "requested" && (
									<p className="text-body-secondary small">
										They asked for:&nbsp;
										{object.refund.items
											.map((line) => `${line.quantity} x ${line.title}`)
											.join(", ")}
									</p>
								)}
							<fieldset className="mb-3" disabled={pending}>
								<legend className="form-label h6">What goes back</legend>
								<div className="form-check">
									<input
										className="form-check-input"
										type="radio"
										name={choiceName}
										id={`${choiceName}-whole`}
										checked={scope === "whole"}
										onChange={() => setScope("whole")}
									/>
									<label
										className="form-check-label"
										htmlFor={`${choiceName}-whole`}
									>
										Everything left on the charge&nbsp;
										<strong>{stripeCurrencyFormatter(leftInCents)}</strong>
									</label>
								</div>
								{refundable.length > 0 && (
									<div className="form-check">
										<input
											className="form-check-input"
											type="radio"
											name={choiceName}
											id={`${choiceName}-items`}
											checked={scope === "items"}
											onChange={() => setScope("items")}
										/>
										<label
											className="form-check-label"
											htmlFor={`${choiceName}-items`}
										>
											Only some of the items
										</label>
									</div>
								)}
								<div className="form-check">
									<input
										className="form-check-input"
										type="radio"
										name={choiceName}
										id={`${choiceName}-amount`}
										checked={scope === "amount"}
										onChange={() => setScope("amount")}
									/>
									<label
										className="form-check-label"
										htmlFor={`${choiceName}-amount`}
									>
										An amount
									</label>
								</div>
							</fieldset>

							{scope === "items" && (
								<ul className="list-group list-group-flush mb-3">
									{refundable.map((item) => (
										<li
											key={`${item?._id}`}
											className="list-group-item d-flex justify-content-between align-items-center gap-3 px-0"
										>
											<span>
												{item?.title}
												<span className="text-body-secondary d-block small">
													{stripeCurrencyFormatter(item?.priceInCents || 0)}
													&nbsp;each &middot; {unitsLeftOn(item)}&nbsp;of&nbsp;
													{item?.quantity}&nbsp;left
												</span>
											</span>
											<span>
												<label
													className="visually-hidden"
													htmlFor={`${choiceName}-qty-${item?._id}`}
												>
													How many {item?.title} go back
												</label>
												<input
													id={`${choiceName}-qty-${item?._id}`}
													type="number"
													className="form-control form-control-sm"
													style={{ width: "5rem" }}
													min={0}
													max={unitsLeftOn(item)}
													step={1}
													value={chosenFor(item)}
													onChange={(e) => setQuantity(item, e.target.value)}
													disabled={pending}
												/>
											</span>
										</li>
									))}
									<li className="list-group-item d-flex justify-content-between px-0">
										<span className="text-body-secondary">
											Items come to about
										</span>
										<strong>{stripeCurrencyFormatter(estimateInCents)}</strong>
									</li>
								</ul>
							)}

							{scope === "amount" && (
								<>
									<label htmlFor={amountId} className="form-label">
										How much goes back
									</label>
									<div className="input-group mb-3">
										<span className="input-group-text">$</span>
										<input
											id={amountId}
											name="amount"
											type="number"
											inputMode="decimal"
											step="0.01"
											min="0.01"
											max={(leftInCents / 100).toFixed(2)}
											className="form-control"
											value={amount}
											onChange={(e) => setAmount(e.target.value)}
											disabled={pending}
										/>
									</div>
								</>
							)}
						</>
					)}
					<label htmlFor={noteId} className="form-label">
						{isReject ? "Why not?" : "Reason"}&nbsp;
						<span className="text-body-secondary">(optional)</span>
					</label>
					<textarea
						id={noteId}
						name="note"
						className="form-control"
						rows={3}
						maxLength={500}
						value={note}
						onChange={(e) => setNote(e.target.value)}
						disabled={pending}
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
						onClick={close}
						disabled={pending}
					>
						Close
					</button>
					<button
						type="button"
						className={`btn btn-sm ${isReject ? "btn-dark" : "btn-warning"}`}
						onClick={confirm}
						disabled={pending || nothingChosen}
					>
						{pending ? (
							<>
								<span
									className="spinner-border spinner-border-sm me-1"
									aria-hidden="true"
								/>
								{isReject ? "Rejecting..." : "Refunding..."}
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

export default RefundModal;
