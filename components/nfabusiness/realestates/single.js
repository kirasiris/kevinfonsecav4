"use client";
import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { stripeCurrencyFormatter } from "befree-utilities";
import DropdownButton from "react-bootstrap/DropdownButton";
import LocalDate from "@/components/global/localdate";
import DeleteModal from "@/components/global/deletemodal";
import ScheduleModal from "@/components/global/schedulemodal";
import {
	useRowMotion,
	runWithFeedback,
} from "@/components/global/actionfeedback";

const Single = ({
	object = {},
	handleArchive = () => {},
	handleDraft = () => {},
	handlePublish = () => {},
	handleTrash = () => {},
	handleSchedule = () => {},
	handleFeature = () => {},
	handleUnfeature = () => {},
	handleDelete = () => {},
	isArchiving = false,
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
		(isArchiving && "Archiving") ||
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
								pathname: `/nfabusiness/realestates/update/${id}`,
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
						<span className="badge bg-dark me-1">{object.status}</span>
						<span className="badge bg-danger me-1">
							{stripeCurrencyFormatter(object.price.inCentsFormat)}
							{object.listingType === "rent" && <>&nbsp;/&nbsp;month</>}
						</span>
						<span className="badge bg-secondary me-1">
							{object.listingType === "rent" ? (
								<>For&nbsp;rent</>
							) : (
								<>Final&nbsp;sale</>
							)}
						</span>
					</div>
				</div>
				<div className="blog-type-list__blog-thumbnail-wrapper has-image d-none d-md-block d-lg-block d-xl-block d-xxl-block">
					<Link
						href={{
							pathname: `/nfabusiness/realestates/update/${id}`,
							query: {},
						}}
						className="blog-type-list__blog-thumbnail-link"
					>
						<Image
							src={
								object.files?.avatar?.location.secure_location ||
								`https://picsum.photos/83/63?blur`
							}
							className="blog-type-list__blog-thumbnail"
							alt={`${object.title}' avatar`}
							width="83"
							height="63"
						/>
					</Link>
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
									pathname: `/nfabusiness/realestates/read/${id}`,
									query: {
										isAdmin: true,
									},
								}}
								className="dropdown-item btn btn-link"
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
								{isPublishing ? <>Publishing&hellip;</> : <>Publish&nbsp;It</>}
							</button>
							<button
								type="button"
								className="dropdown-item btn btn-sm"
								disabled={isBusy}
								onClick={() => run(handleArchive)}
							>
								{isArchiving ? <>Trashing&hellip;</> : <>Trash&nbsp;It</>}
							</button>
							<ScheduleModal
								object={object}
								as="button"
								size="sm"
								classStr="dropdown-item"
								disabled={isBusy}
								scheduling={isScheduling}
								action={handleSchedule}
							/>
							{!object.featured && (
								<button
									type="button"
									className="dropdown-item btn btn-sm"
									disabled={isBusy}
									onClick={() => run(handleFeature)}
								>
									{isFeaturing ? <>Featuring&hellip;</> : <>Feature&nbsp;It</>}
								</button>
							)}
							{object.featured && (
								<button
									type="button"
									className="dropdown-item btn btn-sm"
									disabled={isBusy}
									onClick={() => run(handleUnfeature)}
								>
									{isUnfeaturing ? (
										<>Unfeaturing&hellip;</>
									) : (
										<>Unfeature&nbsp;It</>
									)}
								</button>
							)}
							<hr />
							<Link
								href={{
									pathname: `/noadmin/comments/create`,
									query: {
										resourceId: id,
										onModel: `Product`,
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
										onModel: `Product`,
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
