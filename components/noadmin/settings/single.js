"use client";
import { useRef } from "react";
import Link from "next/link";
import DropdownButton from "react-bootstrap/DropdownButton";
import LocalDate from "@/components/global/localdate";
import DeleteModal from "@/components/global/deletemodal";
import {
	useRowMotion,
	runWithFeedback,
} from "@/components/global/actionfeedback";

const Single = ({
	object = {},
	handleDraft = () => {},
	handlePublish = () => {},
	handleTrash = () => {},
	handleSchedule = () => {},
	handleFeature = () => {},
	handleUnfeature = () => {},
	handleDelete = () => {},
	handleEnableMaintenance = () => {},
	handleDisableMaintenance = () => {},
	handleEnableInspectElement = () => {},
	handleDisableInspectElement = () => {},
	isDrafting = false,
	isPublishing = false,
	isTrashing = false,
	isScheduling = false,
	isFeaturing = false,
	isUnfeaturing = false,
	isDeleting = false,
	isEnablingMaintenance = false,
	isDisablingMaintenance = false,
	isEnablingInspectElement = false,
	isDisablingInspectElement = false,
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
		(isScheduling && "Scheduling") ||
		(isFeaturing && "Featuring") ||
		(isUnfeaturing && "Unfeaturing") ||
		(isDeleting && "Deleting") ||
		(isEnablingMaintenance && "Turning maintenance mode on") ||
		(isDisablingMaintenance && "Turning maintenance mode off") ||
		(isEnablingInspectElement && "Allowing inspect element") ||
		(isDisablingInspectElement && "Blocking inspect element") ||
		"";
	const isBusy = busyLabel !== "";

	const inMaintenance = object.maintenance === true;
	const inspectAllowed = object.inspectElement === true;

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
								pathname: `/noadmin/settings/update/${id}`,
								query: {},
							}}
							className="blog-item__title-link"
						>
							{object.title}
						</Link>
					</h1>
					<div className="blog-item__meta">
						<span className="badge bg-dark me-1">
							<LocalDate value={object.createdAt} />
						</span>
						<span
							className={`badge me-1 ${
								inMaintenance ? "bg-warning text-dark" : "bg-success"
							}`}
						>
							{inMaintenance ? "Maintenance mode on" : "Site live"}
						</span>
						<span
							className={`badge me-1 ${
								inspectAllowed ? "bg-success" : "bg-secondary"
							}`}
						>
							{inspectAllowed
								? "Inspect element allowed"
								: "Inspect element blocked"}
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
									pathname: `/noadmin/settings/update/${id}`,
									query: {
										isAdmin: true,
									},
								}}
								className="dropdown-item btn btn-link"
							>
								View&nbsp;It
							</Link>
							<hr />
							{inMaintenance ? (
								<button
									type="button"
									className="dropdown-item btn btn-sm"
									disabled={isBusy}
									onClick={() => run(handleDisableMaintenance)}
								>
									{isDisablingMaintenance ? (
										<>Bringing&nbsp;the&nbsp;site&nbsp;back&hellip;</>
									) : (
										<>Bring&nbsp;The&nbsp;Site&nbsp;Back</>
									)}
								</button>
							) : (
								<button
									type="button"
									className="dropdown-item btn btn-sm"
									disabled={isBusy}
									onClick={() => run(handleEnableMaintenance)}
								>
									{isEnablingMaintenance ? (
										<>Closing&nbsp;for&nbsp;maintenance&hellip;</>
									) : (
										<>Close&nbsp;For&nbsp;Maintenance</>
									)}
								</button>
							)}
							{inspectAllowed ? (
								<button
									type="button"
									className="dropdown-item btn btn-sm"
									disabled={isBusy}
									onClick={() => run(handleDisableInspectElement)}
								>
									{isDisablingInspectElement ? (
										<>Blocking&nbsp;inspect&nbsp;element&hellip;</>
									) : (
										<>Block&nbsp;Inspect&nbsp;Element</>
									)}
								</button>
							) : (
								<button
									type="button"
									className="dropdown-item btn btn-sm"
									disabled={isBusy}
									onClick={() => run(handleEnableInspectElement)}
								>
									{isEnablingInspectElement ? (
										<>Allowing&nbsp;inspect&nbsp;element&hellip;</>
									) : (
										<>Allow&nbsp;Inspect&nbsp;Element</>
									)}
								</button>
							)}
							<hr />
							<DeleteModal
								id={id}
								sId={null}
								location=""
								as="button"
								size="sm"
								classStr={`dropdown-item`}
								action={(id, sId, options) => handleDelete(object, options)}
								itemTitle={object.title}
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
