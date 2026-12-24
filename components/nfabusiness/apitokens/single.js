"use client";
import { useRef } from "react";
import DropdownButton from "react-bootstrap/DropdownButton";
import LocalDate from "@/components/global/localdate";
import DeleteModal from "@/components/global/deletemodal";
import {
	useRowMotion,
	runWithFeedback,
} from "@/components/global/actionfeedback";
import TokenLimitModal from "./limitmodal";

// What a token is spending, and out of what. A website with its own limit is
// the admin's doing, so it says so rather than quietly disagreeing with the
// developer's plan
export const tokenLimitText = (object = {}) => {
	const used = object?.usage?.windowCount || 0;
	const override = object?.requestLimitOverride;
	const limit =
		override === null || override === undefined
			? object?.quota?.limit
			: override;

	if (limit === null || limit === undefined) return `Used ${used}`;

	return `${used} of ${limit}`;
};

const STATUS_COLOURS = {
	active: "bg-success",
	blocked: "bg-warning text-dark",
	revoked: "bg-secondary",
};

const Single = ({
	object = {},
	handleSetLimit = () => {},
	handleReset = () => {},
	handleRevoke = () => {},
	handleDelete = () => {},
	isSettingLimit = false,
	isResetting = false,
	isRevoking = false,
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
		(isSettingLimit && "Saving the limit") ||
		(isResetting && "Resetting") ||
		(isRevoking && "Revoking") ||
		(isDeleting && "Deleting") ||
		"";
	const isBusy = busyLabel !== "";

	const status = object?.status || (object?.active ? "active" : "revoked");
	const developer =
		object?.user?.username || object?.user?.name || object?.user?.email || "";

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
						<span className="blog-item__title-link">
							<code>{object.websiteHost}</code>
							{object.title && object.title !== object.websiteHost && (
								<>&nbsp;&middot;&nbsp;{object.title}</>
							)}
						</span>
					</h1>
					<div className="blog-item__meta">
						<span className="badge bg-dark me-1">
							<LocalDate value={object.createdAt} />
						</span>
						<span
							className={`badge ${STATUS_COLOURS[status] || "bg-dark"} me-1`}
						>
							{status}
						</span>
						{developer && (
							<span className="badge bg-dark me-1">{developer}</span>
						)}
						<span className="badge bg-dark me-1">{tokenLimitText(object)}</span>
						{object.requestLimitOverride !== null &&
							object.requestLimitOverride !== undefined && (
								<span className="badge bg-danger me-1">Own&nbsp;limit</span>
							)}
						{object.membership?.title && (
							<span className="badge bg-dark me-1">
								{object.membership.title}
							</span>
						)}
						<span className="badge bg-dark me-1">
							Generation&nbsp;{object.generation || 1}
						</span>
						<span className="badge bg-dark me-1">
							{object.tokenPrefix || "secret hidden"}
						</span>
						{object.usage?.blockedUntil && (
							<span className="badge bg-warning text-dark me-1">
								Blocked&nbsp;until&nbsp;
								<LocalDate value={object.usage.blockedUntil} />
							</span>
						)}
						{object.lastUsedAt && (
							<span className="badge bg-dark">
								Last&nbsp;call&nbsp;
								<LocalDate value={object.lastUsedAt} />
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
							<TokenLimitModal
								object={object}
								as="button"
								size="sm"
								classStr="dropdown-item"
								disabled={isBusy}
								action={(item, body) => handleSetLimit(item, body)}
							/>
							<button
								type="button"
								className="dropdown-item btn btn-sm"
								disabled={isBusy}
								onClick={() => run(handleReset)}
							>
								{isResetting ? <>Resetting&hellip;</> : <>Reset&nbsp;Window</>}
							</button>
							{object.active && (
								<button
									type="button"
									className="dropdown-item btn btn-sm"
									disabled={isBusy}
									onClick={() => run(handleRevoke)}
								>
									{isRevoking ? <>Revoking&hellip;</> : <>Revoke&nbsp;It</>}
								</button>
							)}
							{!object.active && (
								<>
									<hr />
									<DeleteModal
										id={id}
										sId={null}
										location=""
										as="button"
										size="sm"
										classStr={`dropdown-item`}
										action={(id, sId, options) => handleDelete(object, options)}
										itemTitle={object.websiteHost}
										disabled={isBusy}
										onDeleted={() => onDeleted(id)}
										displayText={true}
									/>
								</>
							)}
						</DropdownButton>
					</span>
				</div>
			</div>
		</li>
	);
};

export default Single;
