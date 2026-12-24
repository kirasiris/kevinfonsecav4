"use client";
import { useId, useState } from "react";
import Button from "react-bootstrap/Button";
import Modal from "react-bootstrap/Modal";
import LocalDate from "@/components/global/localdate";
import { useConfirmAction } from "@/components/global/actionfeedback";

/**
 * Puts an invoice back in somebody's inbox.
 *
 * This is the answer to "I never got my invoice": most of the time the right
 * move is to send it again to the address on it, which is what this does with
 * nothing typed. Sometimes the buyer gave the wrong address at checkout, so
 * the shop may retype one, and the delivery log underneath shows every
 * attempt so far rather than leaving anybody guessing
 */
const SendInvoiceModal = ({
	object = {},
	as = "button",
	size = "sm",
	classStr = "",
	disabled = false,
	action = () => {},
	onSettled = () => {},
}) => {
	const titleId = useId();
	const emailId = useId();
	const noteId = useId();

	const [email, setEmail] = useState("");
	const [note, setNote] = useState("");

	const deliveries = Array.isArray(object?.emails) ? object.emails : [];

	const { show, pending, error, bodyRef, open, close, confirm, handleExited } =
		useConfirmAction({
			action: () =>
				action(object, {
					// Empty means "the address already on the invoice", which the
					// API resolves; it never trusts a blank string
					email: email.trim() || undefined,
					note: note.trim() || undefined,
				}),
			failText: "Could not send that invoice. Please try again.",
			onDone: onSettled,
		});

	return (
		<>
			<Button
				variant="primary"
				size={size}
				onClick={open}
				as={as}
				className={classStr}
				disabled={disabled}
			>
				Send&nbsp;It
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
						Send this invoice
					</div>
				</Modal.Header>
				<div className="modal-body" ref={bodyRef}>
					<p className="mb-2">
						Invoice&nbsp;<strong>{object?.invoiceNumber}</strong>
						&nbsp;&middot;&nbsp;
						{object?.summary?.total?.inHumanFormat}
						{object?.orderNumber && (
							<>
								&nbsp;&middot;&nbsp;order&nbsp;
								<strong>{object.orderNumber}</strong>
							</>
						)}
					</p>
					<label htmlFor={emailId} className="form-label">
						Send it to&nbsp;
						<span className="text-body-secondary">
							(leave empty for {object?.email})
						</span>
					</label>
					<input
						id={emailId}
						name="email"
						type="email"
						className="form-control mb-3"
						placeholder={object?.email}
						value={email}
						onChange={(e) => setEmail(e.target.value)}
						disabled={pending}
					/>
					<label htmlFor={noteId} className="form-label">
						A note to go with it&nbsp;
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
					{deliveries.length > 0 && (
						<>
							<p className="form-label mt-3 mb-1">Already sent</p>
							<ul className="list-group list-group-flush small">
								{deliveries
									.slice(-5)
									.reverse()
									.map((delivery, index) => (
										<li
											key={`${delivery?.sentAt || index}-${delivery?.to}`}
											className="list-group-item px-0 d-flex justify-content-between gap-2"
										>
											<span>
												{delivery?.to}
												<span className="text-body-secondary d-block">
													<LocalDate value={delivery?.sentAt} />
												</span>
											</span>
											<span
												className={`badge align-self-start ${
													delivery?.status === "failed"
														? "bg-danger"
														: "bg-success"
												}`}
											>
												{delivery?.status}
											</span>
										</li>
									))}
							</ul>
						</>
					)}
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
								Sending...
							</>
						) : error ? (
							"Try again"
						) : (
							"Send"
						)}
					</button>
				</div>
			</Modal>
		</>
	);
};

export default SendInvoiceModal;
