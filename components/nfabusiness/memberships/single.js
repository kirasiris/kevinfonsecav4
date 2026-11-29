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

const formatPrice = (cents) =>
	Number.isFinite(cents)
		? (cents / 100).toLocaleString("en-US", {
				style: "currency",
				currency: "usd",
			})
		: "";

const Single = ({
	object = {},
	handleActivate = () => {},
	handleDisactivate = () => {},
	handleDelete = () => {},
	isActivating = false,
	isDisactivating = false,
	isDeleting = false,
	leaving = false,
	entering = false,
	onLeft = () => {},
	onEntered = () => {},
	onDeleted = () => {},
}) => {
	const rowRef = useRef(null);
	const id = object._id;
	const stripePriceId = object.price?.default_price;

	const price = formatPrice(object.price?.inCentsFormat ?? object.priceInCents);

	const busyLabel =
		(isActivating && "Activating") ||
		(isDisactivating && "Deactivating") ||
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
								pathname: `/nfabusiness/memberships/update/${id}`,
								query: {},
							}}
							className="blog-item__title-link"
						>
							{object.title}
							{stripePriceId && <>-({stripePriceId})</>}
						</Link>
					</h1>
					<div className="blog-item__meta">
						<span
							className={`badge me-1 ${
								object.active ? "bg-dark" : "bg-secondary"
							}`}
						>
							{object.active ? "active" : "inactive"}
						</span>
						{price && (
							<span className="blog-item__meta-time-status">{price}</span>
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
									pathname: `/nfabusiness/membership/read/${id}`,
									query: {
										isAdmin: true,
									},
								}}
								className="dropdown-item btn btn-link"
								target="_blank"
							>
								View&nbsp;It
							</Link>
							{!object.active && (
								<button
									type="button"
									className="dropdown-item btn btn-sm"
									disabled={isBusy}
									onClick={() => run(handleActivate)}
								>
									{isActivating ? (
										<>Activating&hellip;</>
									) : (
										<>Activate&nbsp;It</>
									)}
								</button>
							)}
							{object.active && (
								<button
									type="button"
									className="dropdown-item btn btn-sm"
									disabled={isBusy}
									onClick={() => run(handleDisactivate)}
								>
									{isDisactivating ? (
										<>Deactivating&hellip;</>
									) : (
										<>Deactivate&nbsp;It</>
									)}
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
										action={() => handleDelete(object)}
										itemTitle={object.title}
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
