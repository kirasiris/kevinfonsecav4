"use client";
import { useRef } from "react";
import Link from "next/link";
import { stripeCurrencyFormatter } from "befree-utilities";
import DropdownButton from "react-bootstrap/DropdownButton";
import LocalDate from "@/components/global/localdate";
import DeleteModal from "@/components/global/deletemodal";
import {
	useRowMotion,
	runWithFeedback,
} from "@/components/global/actionfeedback";

// Percentage points stay points, a fixed code is money off
export const discountValueText = (object = {}) =>
	object?.type === "percentage"
		? `${object?.value || 0}% off`
		: `${stripeCurrencyFormatter(object?.value || 0)} off`;

const Single = ({
	object = {},
	handleDraft = () => {},
	handlePublish = () => {},
	handleTrash = () => {},
	handleDelete = () => {},
	isDrafting = false,
	isPublishing = false,
	isTrashing = false,
	isDeleting = false,
	leaving = false,
	entering = false,
	onLeft = () => {},
	onEntered = () => {},
	onDeleted = () => {},
}) => {
	const rowRef = useRef(null);
	const id = object._id;

	const busyLabel =
		(isDrafting && "Drafting") ||
		(isPublishing && "Publishing") ||
		(isTrashing && "Trashing") ||
		(isDeleting && "Deleting") ||
		"";
	const isBusy = busyLabel !== "";

	const used = object?.timesRedeemed || 0;
	const cap = object?.maxRedemptions || 0;

	useRowMotion(rowRef, { id, leaving, entering, onLeft, onEntered });

	const run = (handler) => runWithFeedback(rowRef, handler, object);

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
								pathname: `/nfabusiness/discounts/update/${id}`,
								query: {},
							}}
							className="blog-item__title-link"
						>
							<code>{object.code}</code>
							{object.title && object.title !== "Untitled" && (
								<>&nbsp;&middot;&nbsp;{object.title}</>
							)}
						</Link>
					</h1>
					<div className="blog-item__meta">
						<span className="badge bg-dark me-1">
							<LocalDate value={object.createdAt} />
						</span>
						<span className="badge bg-dark me-1">{object.status}</span>
						<span className="badge bg-danger me-1">
							{discountValueText(object)}
						</span>
						<span
							className={`badge ${object.active ? "bg-success" : "bg-secondary"} me-1`}
						>
							{object.active ? "active" : "switched off"}
						</span>
						<span className="badge bg-dark me-1">
							Used&nbsp;{used}
							{cap > 0 ? `/${cap}` : ""}
						</span>
						{object.minSubtotalInCents > 0 && (
							<span className="badge bg-dark me-1">
								Over&nbsp;
								{stripeCurrencyFormatter(object.minSubtotalInCents)}
							</span>
						)}
						{object.endsAt && (
							<span className="badge bg-dark">
								Ends&nbsp;
								<LocalDate value={object.endsAt} />
							</span>
						)}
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
										<span className="position-absolute top-50 start-50 translate-middle d-flex align-items-center gap-1">
											<span
												className="spinner-border spinner-border-sm"
												aria-hidden="true"
											/>
											<span className="visually-hidden">{busyLabel}</span>
										</span>
									)}
								</span>
							}
							size="sm"
							variant="secondary"
							disabled={isBusy}
						>
							<Link
								href={{
									pathname: `/nfabusiness/discounts/update/${id}`,
									query: {},
								}}
								className="dropdown-item btn btn-link"
							>
								Edit&nbsp;It
							</Link>
							<button
								type="button"
								className="dropdown-item btn btn-sm"
								disabled={isBusy}
								onClick={() => run(handleDraft)}
							>
								{isDrafting ? <>Drafting&hellip;</> : <>Draft&nbsp;It</>}
							</button>
							<button
								type="button"
								className="dropdown-item btn btn-sm"
								disabled={isBusy}
								onClick={() => run(handlePublish)}
							>
								{isPublishing ? <>Publishing&hellip;</> : <>Publish&nbsp;It</>}
							</button>
							<button
								type="button"
								className="dropdown-item btn btn-sm"
								disabled={isBusy}
								onClick={() => run(handleTrash)}
							>
								{isTrashing ? <>Trashing&hellip;</> : <>Trash&nbsp;It</>}
							</button>
							<hr />
							<DeleteModal
								id={id}
								sId={null}
								location=""
								as="button"
								size="sm"
								classStr={`dropdown-item`}
								action={(id, sId, options) => handleDelete(object, options)}
								itemTitle={object.code}
								disabled={isBusy}
								onDeleted={() => onDeleted(id)}
								displayText={true}
							/>
						</DropdownButton>
					</span>
				</div>
			</div>
		</li>
	);
};

export default Single;
