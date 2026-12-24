"use client";
import { useRef } from "react";
import Link from "next/link";
import DropdownButton from "react-bootstrap/DropdownButton";
import LocalDate from "@/components/global/localdate";
import SendInvoiceModal from "@/components/nfabusiness/invoices/sendmodal";
import {
	useRowMotion,
	runWithFeedback,
} from "@/components/global/actionfeedback";

const STATUS_BADGE = {
	paid: { tone: "bg-success", label: "paid" },
	partially_refunded: {
		tone: "bg-warning text-dark",
		label: "partly refunded",
	},
	refunded: { tone: "bg-warning text-dark", label: "refunded" },
	void: { tone: "bg-secondary", label: "void" },
};

const Single = ({
	object = {},
	handleSend = () => {},
	handleVoid = () => {},
	isSending = false,
	isVoiding = false,
	leaving = false,
	entering = false,
	onLeft = () => {},
	onEntered = () => {},
}) => {
	const rowRef = useRef(null);
	const id = object._id;

	const busyLabel = (isSending && "Sending") || (isVoiding && "Voiding") || "";
	const isBusy = busyLabel !== "";

	useRowMotion(rowRef, { id, leaving, entering, onLeft, onEntered });

	const run = (handler) => runWithFeedback(rowRef, handler, object);

	const status = object?.status || "paid";
	const badge = STATUS_BADGE[status];
	const isVoid = status === "void";
	const billedTo =
		object?.user?.username || object?.user?.name || object?.email || "Guest";
	// What the shop needs at a glance: did this one ever land in an inbox?
	const lastDelivery = Array.isArray(object?.emails)
		? object.emails[object.emails.length - 1]
		: undefined;

	return (
		<li
			ref={rowRef}
			className="list-group-item"
			aria-busy={isBusy || undefined}
			style={
				leaving
					? { overflow: "hidden", pointerEvents: "none" }
					: entering
						? { overflow: "hidden" }
						: undefined
			}
		>
			<div className="blog-item__panel">
				<div
					className="blog-item__detail"
					style={{
						opacity: isBusy ? 0.55 : 1,
						transition: "opacity 150ms ease",
					}}
				>
					<div className="blog-item__info"></div>
					<h1 className="blog-item__title">
						<Link
							href={{
								pathname: `/nfabusiness/invoices/read/${id}`,
								query: {},
							}}
							className="blog-item__title-link"
						>
							{object.invoiceNumber}
							<span className="text-body-secondary">&nbsp;&mdash;&nbsp;</span>
							{billedTo}
						</Link>
					</h1>
					<div className="blog-item__meta">
						<span className="badge bg-dark me-1">
							<LocalDate value={object.issuedAt || object.createdAt} />
						</span>
						<span className="badge bg-dark me-1">
							{object.kind === "lease" ? "rent" : "purchase"}
						</span>
						{badge && (
							<span className={`badge ${badge.tone} me-1`}>{badge.label}</span>
						)}
						{object.lastSentAt ? (
							<span
								className={`badge me-1 ${
									lastDelivery?.status === "failed"
										? "bg-danger"
										: "bg-info text-dark"
								}`}
							>
								{lastDelivery?.status === "failed" ? "send failed" : "sent"}
							</span>
						) : (
							<span className="badge bg-secondary me-1">never sent</span>
						)}
						<span className="badge bg-danger">
							{object?.summary?.total?.inHumanFormat}
						</span>
					</div>
				</div>
				<div className="blog-actions-ellipsis-menu">
					<span className="ellipsis-menu">
						<DropdownButton
							title={
								<span className="position-relative d-inline-block">
									<span className={isBusy ? "invisible" : undefined}>
										Options
									</span>
									{isBusy && (
										<span className="position-absolute top-50 start-50 translate-middle d-flex">
											<span
												className="spinner-border spinner-border-sm"
												aria-hidden="true"
											/>
											<span className="visually-hidden">{busyLabel}...</span>
										</span>
									)}
								</span>
							}
							variant="secondary"
							disabled={isBusy || leaving}
						>
							<Link
								href={{
									pathname: `/nfabusiness/invoices/read/${id}`,
									query: {},
								}}
								className="dropdown-item btn btn-link"
							>
								View&nbsp;It
							</Link>
							{object.order && (
								<Link
									href={{
										pathname: `/nfabusiness/orders/read/${
											object.order?._id || object.order
										}`,
										query: {},
									}}
									className="dropdown-item btn btn-link"
								>
									View&nbsp;Order
								</Link>
							)}
							<hr />
							<SendInvoiceModal
								object={object}
								as="button"
								size="sm"
								classStr="dropdown-item"
								disabled={isBusy || isVoid}
								action={handleSend}
							/>
							<button
								type="button"
								className="dropdown-item btn btn-sm"
								disabled={isBusy || isVoid}
								onClick={() => run(handleVoid)}
							>
								{isVoiding ? <>Voiding&hellip;</> : <>Void&nbsp;It</>}
							</button>
						</DropdownButton>
					</span>
				</div>
			</div>
		</li>
	);
};

export default Single;
