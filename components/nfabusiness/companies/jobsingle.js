"use client";
import { useRef } from "react";
import Link from "next/link";
import DropdownButton from "react-bootstrap/DropdownButton";
import DeleteModal from "@/components/global/deletemodal";
import {
	actionFailed,
	flashElement,
	shakeElement,
	useRowMotion,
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
	isDrafting = false,
	isPublishing = false,
	isTrashing = false,
	isScheduling = false,
	isFeaturing = false,
	isUnfeaturing = false,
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
		(isScheduling && "Scheduling") ||
		(isFeaturing && "Featuring") ||
		(isUnfeaturing && "Unfeaturing") ||
		(isDeleting && "Deleting") ||
		"";
	const isBusy = busyLabel !== "";

	useRowMotion(rowRef, { id, leaving, entering, onLeft, onEntered });

	const run = async (handler) => {
		const res = await handler(object);
		const node = rowRef.current;
		if (!node) return;
		if (actionFailed(res)) {
			flashElement(node, "error");
			shakeElement(node);
		} else {
			flashElement(node, "success");
		}
	};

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
			<div className="float-start">
				<Link
					href={{
						pathname: `/nfabusiness/companies/job/${id}/update`,
						query: {},
					}}
				>
					<span className="badge bg-secondary me-1">
						{object?.orderingNumber}
					</span>
					{object?.title}
				</Link>
			</div>
			<div className="float-end">
				<div className="blog-item__panel">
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
										pathname: `/job/${id}/${object?.slug}`,
										query: {
											isAdmin: true,
										},
									}}
									className="dropdown-item btn btn-link"
									target="_blank"
								>
									View&nbsp;It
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
									{isPublishing ? (
										<>Publishing&hellip;</>
									) : (
										<>Publish&nbsp;It</>
									)}
								</button>
								<button
									type="button"
									className="dropdown-item btn btn-sm"
									disabled={isBusy}
									onClick={() => run(handleTrash)}
								>
									{isTrashing ? <>Trashing&hellip;</> : <>Trash&nbsp;It</>}
								</button>
								<button
									type="button"
									className="dropdown-item btn btn-sm"
									disabled={isBusy}
									onClick={() => run(handleSchedule)}
								>
									{isScheduling ? (
										<>Scheduling&hellip;</>
									) : (
										<>Schedule&nbsp;It</>
									)}
								</button>
								<hr />
								<Link
									href={{
										pathname: `/noadmin/comments/create`,
										query: {
											resourceId: id,
											onModel: `Job`,
										},
									}}
									className="dropdown-item btn btn-link"
								>
									Add&nbsp;Comment
								</Link>
								<Link
									href={{
										pathname: `/noadmin/reports/create`,
										query: {
											resourceId: id,
											onModel: `Job`,
										},
									}}
									className="dropdown-item btn btn-link"
								>
									Add&nbsp;Report
								</Link>
								<hr />
								<DeleteModal
									id={id}
									sId={null}
									location=""
									as="button"
									size="sm"
									classStr={`dropdown-item`}
									action={() => handleDelete(object)}
									itemTitle={object.title}
									disabled={isBusy}
									onDeleted={() => onDeleted(id)}
									displayText={true}
								/>
							</DropdownButton>
						</span>
					</div>
				</div>
			</div>
		</li>
	);
};

export default Single;
