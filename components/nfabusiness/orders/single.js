"use client";
import { useRef } from "react";
import Link from "next/link";
import DropdownButton from "react-bootstrap/DropdownButton";
import LocalDate from "@/components/global/localdate";
import RefundModal from "@/components/nfabusiness/orders/refundmodal";
import {
	useRowMotion,
	runWithFeedback,
} from "@/components/global/actionfeedback";

const REFUND_BADGE = {
	requested: { tone: "bg-info text-dark", label: "refund requested" },
	refunded: { tone: "bg-warning text-dark", label: "refunded" },
	partially_refunded: {
		tone: "bg-warning text-dark",
		label: "partly refunded",
	},
	rejected: { tone: "bg-secondary", label: "refund rejected" },
	failed: { tone: "bg-danger", label: "refund failed" },
};

const Single = ({
	object = {},
	handleShip = () => {},
	handleDeliver = () => {},
	handleRefund = () => {},
	handleRejectRefund = () => {},
	isShipping = false,
	isDelivering = false,
	isRefunding = false,
	isRejecting = false,
	leaving = false,
	entering = false,
	onLeft = () => {},
	onEntered = () => {},
}) => {
	const rowRef = useRef(null);
	const id = object._id;

	const busyLabel =
		(isShipping && "Shipping") ||
		(isDelivering && "Delivering") ||
		(isRefunding && "Refunding") ||
		(isRejecting && "Rejecting") ||
		"";
	const isBusy = busyLabel !== "";

	useRowMotion(rowRef, { id, leaving, entering, onLeft, onEntered });

	const run = (handler) => runWithFeedback(rowRef, handler, object);

	const refundStatus = object?.refund?.status || "none";
	const refundBadge = REFUND_BADGE[refundStatus];
	const paid = object?.paymentStatus === "completed";
	// The same rule the API holds: an order ships once, and shipping it again
	// would move the date and email the buyer a second time
	const shippable = paid && ["processing", "paid"].includes(object?.status);
	// Partly refunded orders can still be refunded again, up to what is left
	const refundable = (object?.summary?.refundable?.inCentsFormat ?? 0) > 0;
	const buyer =
		object?.user?.username || object?.user?.name || object?.email || "Guest";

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
								pathname: `/nfabusiness/orders/read/${id}`,
								query: {},
							}}
							className="blog-item__title-link"
						>
							{object.orderNumber}
							<span className="text-body-secondary">&nbsp;&mdash;&nbsp;</span>
							{buyer}
						</Link>
					</h1>
					<div className="blog-item__meta">
						<span className="badge bg-dark me-1">
							<LocalDate value={object.createdAt} />
						</span>
						<span className="badge bg-dark me-1">{object.status}</span>
						<span
							className={`badge ${paid ? "bg-success" : "bg-secondary"} me-1`}
						>
							{object.paymentStatus}
						</span>
						{refundBadge && (
							<span className={`badge ${refundBadge.tone} me-1`}>
								{refundBadge.label}
							</span>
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
									pathname: `/nfabusiness/orders/read/${id}`,
									query: {},
								}}
								className="dropdown-item btn btn-link"
							>
								View&nbsp;It
							</Link>
							<Link
								href={{
									pathname: `/nfabusiness/invoices/search`,
									query: { keyword: object.orderNumber },
								}}
								className="dropdown-item btn btn-link"
							>
								Its&nbsp;Invoice
							</Link>
							<button
								type="button"
								className="dropdown-item btn btn-sm"
								disabled={isBusy || !shippable}
								onClick={() => run(handleShip)}
							>
								{isShipping ? <>Shipping&hellip;</> : <>Ship&nbsp;It</>}
							</button>
							<button
								type="button"
								className="dropdown-item btn btn-sm"
								disabled={isBusy || object.status !== "shipped"}
								onClick={() => run(handleDeliver)}
							>
								{isDelivering ? <>Delivering&hellip;</> : <>Deliver&nbsp;It</>}
							</button>
							<hr />
							<RefundModal
								object={object}
								mode="refund"
								as="button"
								size="sm"
								classStr="dropdown-item"
								disabled={isBusy || !paid || !refundable}
								action={handleRefund}
							/>
							{refundStatus === "requested" && (
								<RefundModal
									object={object}
									mode="reject"
									as="button"
									size="sm"
									classStr="dropdown-item"
									disabled={isBusy}
									action={handleRejectRefund}
								/>
							)}
						</DropdownButton>
					</span>
				</div>
			</div>
		</li>
	);
};

export default Single;
