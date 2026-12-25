"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import LocalDate from "@/components/global/localdate";
import RefundModal from "@/components/nfabusiness/orders/refundmodal";
import { isFailure, safeFetch } from "@/helpers/filemanagerhelpers";
import { actionMessage } from "@/components/global/actionfeedback";

const STATUS_CLASS = {
	pending: "bg-secondary",
	processing: "bg-info text-dark",
	completed: "bg-success",
	shipped: "bg-primary",
	delivered: "bg-success",
	cancelled: "bg-danger",
	refunded: "bg-warning text-dark",
	failed: "bg-danger",
};

// What the buyer has been emailed about. The API records a notice before it
// sends it, so what is here is what went out, each status only once
const NOTICE_LABEL = {
	processing: "being prepared",
	shipped: "shipped",
	delivered: "delivered",
	cancelled: "cancelled",
};

const REFUND_LABEL = {
	none: "No refund",
	requested: "Waiting on you",
	refunded: "Refunded",
	partially_refunded: "Partly refunded",
	rejected: "Turned down",
	failed: "Refund failed",
};

const AddressBlock = ({ title = "", address = null }) => {
	if (!address?.line1) return null;

	return (
		<div className="col-md-6 mb-3">
			<h6 className="text-body-secondary text-uppercase small">{title}</h6>
			<address className="mb-0">
				{address.name && (
					<>
						{address.name}
						<br />
					</>
				)}
				{address.line1}
				<br />
				{address.line2 && (
					<>
						{address.line2}
						<br />
					</>
				)}
				{address.city}, {address.state} {address.postal_code}
				<br />
				{address.country}
			</address>
		</div>
	);
};

const Detail = ({ object = {} }) => {
	const router = useRouter();

	const [order, setOrder] = useState(object);
	const [moving, setMoving] = useState("");

	const id = order?._id;
	const summary = order?.summary || {};
	const refund = order?.refund || {};
	const refunds = refund?.entries || [];
	const paid = order?.paymentStatus === "completed";
	// The same rule the API holds: an order ships once, so shipping it again
	// cannot move the date or email the buyer twice
	const shippable = paid && ["processing", "paid"].includes(order?.status);
	// An order can be refunded again for as long as money is left on it
	const refundable = (summary?.refundable?.inCentsFormat ?? 0) > 0;
	const notices = order?.statusEmails || [];

	// The read page is a single order, so a move keeps what the API returns
	// instead of asking for the row again
	const move = async (action, path, done) => {
		if (moving) return;
		setMoving(action);
		const res = await safeFetch(
			`/noadmin/stripe/orders/${id}/${path}`,
			"PUT",
			"no-cache",
		);
		setMoving("");
		if (isFailure(res)) {
			toast.error(actionMessage(res, `Could not ${done.verb} this order`));
			return res;
		}
		toast.success(done.text);
		setOrder((prev) => ({ ...prev, ...(res?.data || {}), user: prev.user }));
		router.refresh();
		return res;
	};

	const settle = (path) => async (item, body) => {
		const res = await safeFetch(
			`/noadmin/stripe/orders/${item?._id}/${path}`,
			"PUT",
			"no-cache",
			body,
		);
		if (isFailure(res)) return res;
		setOrder((prev) => ({ ...prev, ...(res?.data || {}), user: prev.user }));
		return res;
	};

	return (
		<>
			<div className="card rounded-0 mb-3">
				<div className="card-header d-flex flex-wrap gap-2 justify-content-between align-items-center">
					<span>
						Order&nbsp;<strong>{order?.orderNumber}</strong>
					</span>
					<span>
						<span
							className={`badge ${STATUS_CLASS[order?.status] || "bg-secondary"} me-1`}
						>
							{order?.status}
						</span>
						<span className={`badge ${paid ? "bg-success" : "bg-secondary"}`}>
							{order?.paymentStatus}
						</span>
					</span>
				</div>
				<div className="card-body">
					<p className="text-body-secondary">
						Placed&nbsp;
						<LocalDate value={order?.createdAt} />
						&nbsp;by&nbsp;
						{order?.user?._id ? (
							<Link href={`/noadmin/users/update/${order.user._id}`}>
								{order.user.username || order.user.name}
							</Link>
						) : (
							"a guest"
						)}
						&nbsp;&middot;&nbsp;{order?.email}
						{order?.phoneNumber && <>&nbsp;&middot;&nbsp;{order.phoneNumber}</>}
					</p>

					<ul className="list-group list-group-flush mb-3">
						{(order?.items || []).map((item, index) => (
							<li
								key={`${item?.resourceId?._id || item?.resourceId || index}`}
								className="list-group-item d-flex justify-content-between gap-3"
							>
								<span>
									{item?.title}
									<span className="text-body-secondary">
										&nbsp;x{item?.quantity}
									</span>
									{item?.refundedQuantity > 0 && (
										<span className="badge bg-warning text-dark ms-2">
											{item.refundedQuantity}&nbsp;refunded
										</span>
									)}
									{/* Whose line it is. One order can carry two sellers'
									    goods, so it is worth saying on every line */}
									{(item?.seller || item?.company) && (
										<span className="text-body-secondary d-block small">
											Sold&nbsp;by&nbsp;
											{item?.seller?._id ? (
												<Link href={`/noadmin/users/read/${item.seller._id}`}>
													{item.seller.username || item.seller.name}
												</Link>
											) : (
												item?.seller?.username ||
												item?.seller?.name ||
												"no seller recorded"
											)}
											{item?.company?.title && (
												<>&nbsp;&middot;&nbsp;{item.company.title}</>
											)}
										</span>
									)}
								</span>
								<span className="text-nowrap">
									{item?.amount?.inHumanFormat}
									{item?.refundedInCents > 0 && (
										<span className="text-body-secondary d-block small">
											-{item?.refundedAmount?.inHumanFormat}&nbsp;back
										</span>
									)}
								</span>
							</li>
						))}
					</ul>

					<div className="row">
						<AddressBlock title="Shipping" address={order?.shippingAddress} />
						<AddressBlock title="Billing" address={order?.billingAddress} />
					</div>

					<ul className="list-unstyled border-top pt-3 mb-0">
						<li className="d-flex justify-content-between py-1">
							<span className="text-body-secondary">Subtotal</span>
							<span>{summary?.subtotal?.inHumanFormat}</span>
						</li>
						{summary?.discount?.inCentsFormat > 0 && (
							<li className="d-flex justify-content-between py-1">
								<span className="text-body-secondary">
									Discount{summary?.code ? ` (${summary.code})` : ""}
								</span>
								<span>-{summary?.discount?.inHumanFormat}</span>
							</li>
						)}
						<li className="d-flex justify-content-between py-1">
							<span className="text-body-secondary">Fee</span>
							<span>{summary?.fee?.inHumanFormat}</span>
						</li>
						{summary?.shipping?.inCentsFormat > 0 && (
							<li className="d-flex justify-content-between py-1">
								<span className="text-body-secondary">Shipping</span>
								<span>{summary?.shipping?.inHumanFormat}</span>
							</li>
						)}
						<li className="d-flex justify-content-between py-2 border-top mt-2">
							<h4 className="mb-0">Total</h4>
							<h4 className="mb-0">{summary?.total?.inHumanFormat}</h4>
						</li>
						{summary?.refunded?.inCentsFormat > 0 && (
							<>
								<li className="d-flex justify-content-between py-1">
									<span className="text-body-secondary">Refunded</span>
									<span>-{summary?.refunded?.inHumanFormat}</span>
								</li>
								<li className="d-flex justify-content-between py-1">
									<span className="text-body-secondary">
										Left on the charge
									</span>
									<span>{summary?.refundable?.inHumanFormat}</span>
								</li>
							</>
						)}
					</ul>
				</div>
				<div className="card-footer d-flex flex-wrap gap-2 align-items-center">
					<button
						type="button"
						className="btn btn-primary btn-sm"
						disabled={!shippable || moving !== ""}
						onClick={() =>
							move("ship", "shipit", {
								verb: "ship",
								text: "Order marked as shipped",
							})
						}
					>
						{moving === "ship" ? <>Shipping&hellip;</> : <>Ship&nbsp;It</>}
					</button>
					<button
						type="button"
						className="btn btn-success btn-sm"
						disabled={moving !== "" || order?.status !== "shipped"}
						onClick={() =>
							move("deliver", "deliverit", {
								verb: "deliver",
								text: "Order marked as delivered",
							})
						}
					>
						{moving === "deliver" ? (
							<>Delivering&hellip;</>
						) : (
							<>Deliver&nbsp;It</>
						)}
					</button>
					{notices.length > 0 && (
						<span className="text-body-secondary small ms-sm-auto">
							Buyer&nbsp;told:&nbsp;
							{notices.map((notice, index) => (
								<span key={`${notice?.status || index}`}>
									{index > 0 && <>,&nbsp;</>}
									{NOTICE_LABEL[notice?.status] || notice?.status}
									&nbsp;
									<LocalDate value={notice?.sentAt} />
								</span>
							))}
						</span>
					)}
				</div>
			</div>

			<div className="card rounded-0">
				<div className="card-header d-flex flex-wrap gap-2 justify-content-between align-items-center">
					<span>Refund</span>
					<span className="badge bg-dark">
						{REFUND_LABEL[refund?.status] || REFUND_LABEL.none}
					</span>
				</div>
				<div className="card-body">
					{refund?.status === "none" || !refund?.status ? (
						<p className="mb-0 text-body-secondary">
							Nobody has asked for this one back. You can still send it back
							yourself; the buyer&apos;s&nbsp;
							{order?.refundWindowDays || 3}&nbsp;day window does not bind you.
						</p>
					) : (
						<ul className="list-unstyled mb-0">
							{refund?.requestedAt && (
								<li>
									Asked for&nbsp;
									<LocalDate value={refund.requestedAt} />
									{refund?.requestedByEmail && (
										<>&nbsp;by {refund.requestedByEmail}</>
									)}
								</li>
							)}
							{refund?.reason && <li>Reason: {refund.reason}</li>}
							{refund?.refundedAt && (
								<li>
									Sent back&nbsp;
									<LocalDate value={refund.refundedAt} />
									&nbsp;&middot;&nbsp;{summary?.refunded?.inHumanFormat}
								</li>
							)}
							{refund?.decidedAt && (
								<li>
									Decided&nbsp;
									<LocalDate value={refund.decidedAt} />
								</li>
							)}
							{refund?.note && <li>Note: {refund.note}</li>}
							{refund?.stripeRefundId && (
								<li className="text-body-secondary small">
									Stripe refund&nbsp;{refund.stripeRefundId}
								</li>
							)}
						</ul>
					)}
					{refunds.length > 0 && (
						<ul className="list-group list-group-flush mt-3">
							{refunds.map((entry, index) => (
								<li
									key={`${entry?.stripeRefundId || index}`}
									className="list-group-item d-flex justify-content-between gap-3 px-0"
								>
									<span>
										<LocalDate value={entry?.refundedAt} />
										{entry?.items?.length > 0 ? (
											<span className="text-body-secondary d-block small">
												{entry.items
													.map((line) => `${line.quantity} x ${line.title}`)
													.join(", ")}
											</span>
										) : (
											<span className="text-body-secondary d-block small">
												An amount off the charge
											</span>
										)}
									</span>
									<span className="text-nowrap">
										-{entry?.amount?.inHumanFormat}
									</span>
								</li>
							))}
						</ul>
					)}
				</div>
				<div className="card-footer d-flex flex-wrap gap-2">
					<RefundModal
						object={order}
						mode="refund"
						as="button"
						size="sm"
						classStr=""
						disabled={!paid || !refundable}
						action={settle("refundit")}
						onSettled={() => {
							toast.success("Order refunded");
							router.refresh();
						}}
					/>
					{refund?.status === "requested" && (
						<RefundModal
							object={order}
							mode="reject"
							as="button"
							size="sm"
							classStr=""
							action={settle("rejectrefundit")}
							onSettled={() => {
								toast.success("Refund turned down");
								router.refresh();
							}}
						/>
					)}
				</div>
			</div>
		</>
	);
};

export default Detail;
