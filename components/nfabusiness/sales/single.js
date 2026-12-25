"use client";
import { useRef } from "react";
import Link from "next/link";
import DropdownButton from "react-bootstrap/DropdownButton";
import LocalDate from "@/components/global/localdate";
import { useRowMotion } from "@/components/global/actionfeedback";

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

/**
 * One seller's share of one order.
 *
 * Nothing is actioned from here: shipping, delivering and refunding all
 * belong to the order itself, which is one click away, because a refund is
 * taken off the whole charge and not off a single seller's lines
 */
const Single = ({
	object = {},
	entering = false,
	onEntered = () => {},
	sellerFilter = "",
}) => {
	const rowRef = useRef(null);
	const id = object._id;

	useRowMotion(rowRef, { id, leaving: false, entering, onEntered });

	const seller =
		object?.seller?.username || object?.seller?.name || "No seller recorded";
	const company = object?.company?.title || "";
	const refundBadge = REFUND_BADGE[object?.refund?.status];
	const sellerId = object?.seller?._id || "";
	const refunded = (object?.summary?.refunded?.inCentsFormat ?? 0) > 0;

	return (
		<li
			ref={rowRef}
			className="list-group-item"
			style={entering ? { overflow: "hidden" } : undefined}
		>
			<div className="blog-item__panel">
				<div className="blog-item__detail">
					<div className="blog-item__info"></div>
					<h1 className="blog-item__title">
						<Link
							href={{
								pathname: `/nfabusiness/orders/read/${object.order}`,
								query: {},
							}}
							className="blog-item__title-link"
						>
							{object.orderNumber}
							<span className="text-body-secondary">&nbsp;&mdash;&nbsp;</span>
							{seller}
						</Link>
					</h1>
					<div className="blog-item__meta">
						<span className="badge bg-dark me-1">
							<LocalDate value={object.createdAt} />
						</span>
						<span className="badge bg-dark me-1">{object.status}</span>
						{company && (
							<span className="badge bg-secondary me-1">{company}</span>
						)}
						<span className="badge bg-secondary me-1">
							{object.quantity}&nbsp;
							{object.quantity === 1 ? "item" : "items"}
						</span>
						{refundBadge && (
							<span className={`badge ${refundBadge.tone} me-1`}>
								{refundBadge.label}
							</span>
						)}
						{refunded && (
							<span className="badge bg-warning text-dark me-1">
								&minus;{object?.summary?.refunded?.inHumanFormat}
							</span>
						)}
						<span className="badge bg-danger">
							{object?.summary?.net?.inHumanFormat}
						</span>
					</div>
					<ul className="list-unstyled small text-body-secondary mb-0">
						{(object.items || []).map((item) => (
							<li key={item._id}>
								{item.quantity}&nbsp;&times;&nbsp;{item.title}
								<span className="text-body-secondary">&nbsp;&mdash;&nbsp;</span>
								{item?.amount?.inHumanFormat}
							</li>
						))}
					</ul>
				</div>
				<div className="blog-actions-ellipsis-menu">
					<span className="ellipsis-menu">
						<DropdownButton title="Options" variant="secondary">
							<Link
								href={{
									pathname: `/nfabusiness/orders/read/${object.order}`,
									query: {},
								}}
								className="dropdown-item btn btn-link"
							>
								Its&nbsp;Order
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
							{sellerId && (
								<Link
									href={{
										pathname: `/nfabusiness/sales`,
										query:
											sellerFilter === sellerId
												? { page: 1, limit: 10 }
												: { page: 1, limit: 10, seller: sellerId },
									}}
									className="dropdown-item btn btn-link"
								>
									{sellerFilter === sellerId ? (
										<>Every&nbsp;Seller</>
									) : (
										<>Only&nbsp;This&nbsp;Seller</>
									)}
								</Link>
							)}
							{sellerId && (
								<Link
									href={{
										pathname: `/noadmin/users/read/${sellerId}`,
										query: {},
									}}
									className="dropdown-item btn btn-link"
								>
									The&nbsp;Seller
								</Link>
							)}
						</DropdownButton>
					</span>
				</div>
			</div>
		</li>
	);
};

export default Single;
