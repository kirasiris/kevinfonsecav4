// "use client";
// import Image from "next/image";
// import Link from "next/link";
// import { stripeCurrencyFormatter } from "befree-utilities";
// import LocalDate from "@/components/global/localdate";
// import DeleteModal from "@/components/global/deletemodal";

// const STOCK_LABEL = {
// 	in_stock: "In stock",
// 	low_stock: "Low on stock",
// 	out_of_stock: "Out of stock",
// };

// const STOCK_CLASS = {
// 	in_stock: "bg-success",
// 	low_stock: "bg-warning text-dark",
// 	out_of_stock: "bg-danger",
// };

// // A wishlist holds products, courses and listings, and each one is read on a
// // page of its own. Anything else is shown without a link rather than sending
// // the buyer to a route that does not exist
// const pathOf = (product = {}) => {
// 	if (product?.postType === "realestate") {
// 		return `/realestate/${product?._id}/${product?.slug}`;
// 	}

// 	if (product?.postType === "product") {
// 		return `/store/${product?._id}/${product?.slug}`;
// 	}

// 	return "";
// };

// const Single = ({
// 	object = {},
// 	objects = [],
// 	setObjects = () => {},
// 	setTotalResults = () => {},
// 	handleRemove = () => {},
// 	onRemoved = () => {},
// }) => {
// 	const product = object?.resourceId || {};
// 	const path = pathOf(product);
// 	const stock = product?.stockStatus;
// 	// A product taken off the shop keeps its place on the list, but it cannot
// 	// be bought from here until it is back
// 	const forSale = product?.status === "published" && product?.active !== false;

// 	return (
// 		<li className="d-flex flex-wrap gap-3 border-bottom my-border-color py-3">
// 			<div className="flex-shrink-0">
// 				<Image
// 					src={
// 						product?.files?.avatar?.location?.secure_location ||
// 						`https://picsum.photos/83/63?blur`
// 					}
// 					alt=""
// 					width={83}
// 					height={63}
// 					style={{ objectFit: "cover" }}
// 				/>
// 			</div>
// 			<div className="flex-grow-1" style={{ minWidth: "12rem" }}>
// 				<h2 className="h6 mb-1 text-pretty">
// 					{path ? (
// 						<Link href={path} className="link-light text-decoration-none">
// 							{product?.title || "This item is no longer listed"}
// 						</Link>
// 					) : (
// 						product?.title || "This item is no longer listed"
// 					)}
// 				</h2>
// 				<div className="d-flex flex-wrap align-items-center gap-2">
// 					<span className="fw-bold">
// 						{stripeCurrencyFormatter(product?.price?.inCentsFormat)}
// 					</span>
// 					{product?.isRental && (
// 						<span className="badge bg-info text-dark">Per&nbsp;month</span>
// 					)}
// 					{stock && (
// 						<span className={`badge ${STOCK_CLASS[stock] || "bg-secondary"}`}>
// 							{STOCK_LABEL[stock] || stock}
// 						</span>
// 					)}
// 					{!forSale && (
// 						<span className="badge bg-secondary">Not&nbsp;on&nbsp;sale</span>
// 					)}
// 					<small className="text-secondary">
// 						Saved&nbsp;
// 						<LocalDate value={object?.createdAt} />
// 					</small>
// 				</div>
// 				{object?.note && (
// 					<small className="text-secondary d-block text-pretty">
// 						{object.note}
// 					</small>
// 				)}
// 			</div>
// 			<div
// 				className="d-flex flex-column gap-2 ms-auto"
// 				style={{ minWidth: "11rem" }}
// 			>
// 				{forSale && product?.isRental !== true && (
// 					<button className="btn btn-secondary btn-sm">
// 						You need to go Armed Code, LLC to Add this Item to your Cart!.
// 					</button>
// 				)}
// 				{forSale && product?.isRental === true && path && (
// 					<Link
// 						href={`${path}/rent`}
// 						className="btn btn-light btn-sm w-100 text-uppercase"
// 					>
// 						Rent this property
// 					</Link>
// 				)}
// 				<DeleteModal
// 					id={object?._id}
// 					itemTitle={product?.title || "This item"}
// 					action={handleRemove}
// 					objects={objects}
// 					setObjects={setObjects}
// 					setTotalResults={setTotalResults}
// 					onDeleted={onRemoved}
// 					classStr="w-100 text-uppercase"
// 				/>
// 			</div>
// 		</li>
// 	);
// };

// export default Single;
"use client";
import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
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
								pathname: `/nfabusiness/wishlists/update/${id}`,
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
					</div>
				</div>
				<div className="blog-type-list__blog-thumbnail-wrapper has-image d-none d-md-block d-lg-block d-xl-block d-xxl-block">
					<Link
						href={{
							pathname: `/nfabusiness/wishlists/update/${id}`,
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
									pathname: `/nfabusiness/wishlists/read/${id}`,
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
								onClick={() => run(handleTrash)}
							>
								{isTrashing ? <>Trashing&hellip;</> : <>Trash&nbsp;It</>}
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
