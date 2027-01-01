"use client";
import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import DropdownButton from "react-bootstrap/DropdownButton";
import { stripeCurrencyFormatter } from "befree-utilities";
import LocalDate from "@/components/global/localdate";
import DeleteModal from "@/components/global/deletemodal";
import { useRowMotion } from "@/components/global/actionfeedback";

const STOCK_LABEL = {
	in_stock: "In stock",
	low_stock: "Low on stock",
	out_of_stock: "Out of stock",
};

const STOCK_CLASS = {
	in_stock: "bg-success",
	low_stock: "bg-warning text-dark",
	out_of_stock: "bg-danger",
};

const SECTION_OF = {
	product: "products",
	realestate: "realestates",
	course: "courses",
};

const READS_ONE = ["realestates", "courses"];

const Single = ({
	object = {},
	handleDelete = () => {},
	isDeleting = false,
	leaving = false,
	entering = false,
	onLeft = () => {},
	onEntered = () => {},
	onDeleted = () => {},
}) => {
	const rowRef = useRef(null);
	const id = object._id;

	const product = object.resourceId || {};
	const section = SECTION_OF[product.postType] || ``;
	const updatePath = section
		? `/nfabusiness/${section}/update/${product._id}`
		: ``;
	const readPath = READS_ONE.includes(section)
		? `/nfabusiness/${section}/read/${product._id}`
		: ``;
	const title = product.title || "This item is no longer listed";
	const stock = product.stockStatus;

	const forSale = product.status === "published" && product.active !== false;

	const busyLabel = isDeleting ? "Deleting" : "";
	const isBusy = busyLabel !== "";

	useRowMotion(rowRef, { id, leaving, entering, onLeft, onEntered });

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
						{updatePath ? (
							<Link
								href={{
									pathname: updatePath,
									query: {},
								}}
								className="blog-item__title-link"
							>
								{title}
							</Link>
						) : (
							<span className="blog-item__title-link">{title}</span>
						)}
					</h1>
					<div className="blog-item__meta">
						<span className="badge bg-dark me-1">
							Saved&nbsp;
							<LocalDate value={object.createdAt} />
						</span>
						<span className="badge bg-dark me-1">
							{stripeCurrencyFormatter(product.price?.inCentsFormat || 0)}
						</span>
						{product.isRental && (
							<span className="badge bg-info text-dark me-1">
								Per&nbsp;month
							</span>
						)}
						{stock && (
							<span
								className={`badge me-1 ${STOCK_CLASS[stock] || "bg-secondary"}`}
							>
								{STOCK_LABEL[stock] || stock}
							</span>
						)}
						{!forSale && (
							<span className="badge bg-secondary me-1">
								Not&nbsp;on&nbsp;sale
							</span>
						)}
						{object.note && (
							<small className="d-block text-pretty">{object.note}</small>
						)}
					</div>
				</div>
				<div className="blog-type-list__blog-thumbnail-wrapper has-image d-none d-md-block d-lg-block d-xl-block d-xxl-block">
					{updatePath ? (
						<Link
							href={{
								pathname: updatePath,
								query: {},
							}}
							className="blog-type-list__blog-thumbnail-link"
						>
							<Image
								src={
									product.files?.avatar?.location?.secure_location ||
									`https://picsum.photos/83/63?blur`
								}
								className="blog-type-list__blog-thumbnail"
								alt={`${title}' avatar`}
								width="83"
								height="63"
							/>
						</Link>
					) : (
						<Image
							src={
								product.files?.avatar?.location?.secure_location ||
								`https://picsum.photos/83/63?blur`
							}
							className="blog-type-list__blog-thumbnail"
							alt={`${title}' avatar`}
							width="83"
							height="63"
						/>
					)}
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
							{readPath && (
								<Link
									href={{
										pathname: readPath,
										query: {
											isAdmin: true,
										},
									}}
									className="dropdown-item btn btn-link"
								>
									View&nbsp;It
								</Link>
							)}
							{updatePath && (
								<Link
									href={{
										pathname: updatePath,
										query: {},
									}}
									className="dropdown-item btn btn-link"
								>
									Edit&nbsp;It
								</Link>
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
								itemTitle={title}
								disabled={isBusy}
								onDeleted={() => onDeleted(id)}
								displayText={true}
								allowForce={false}
							/>
						</DropdownButton>
					</span>
				</div>
			</div>
		</li>
	);
};

export default Single;
