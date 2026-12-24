"use client";
import { useRef } from "react";
import Link from "next/link";
import DropdownButton from "react-bootstrap/DropdownButton";
import LocalDate from "@/components/global/localdate";
import { useRowMotion } from "@/components/global/actionfeedback";

/**
 * One buyer who has a Stripe customer, and so may have cards saved.
 *
 * The row says who they are and what their cards are holding up; the card
 * details themselves live one click away, because reading them costs a call
 * to Stripe and this page would otherwise make one per row
 */
const Single = ({
	object = {},
	leaving = false,
	entering = false,
	onLeft = () => {},
	onEntered = () => {},
}) => {
	const rowRef = useRef(null);
	const id = object._id;

	useRowMotion(rowRef, { id, leaving, entering, onLeft, onEntered });

	return (
		<li
			ref={rowRef}
			className="list-group-item"
			style={
				leaving
					? { overflow: "hidden", pointerEvents: "none" }
					: entering
						? { overflow: "hidden" }
						: undefined
			}
		>
			<div className="blog-item__panel">
				<div className="blog-item__detail">
					<div className="blog-item__info"></div>
					<h1 className="blog-item__title">
						<Link
							href={{
								pathname: `/nfabusiness/cards/read/${id}`,
								query: {},
							}}
							className="blog-item__title-link"
						>
							{object.username || object.name}
							<span className="text-body-secondary">&nbsp;&mdash;&nbsp;</span>
							{object.email}
						</Link>
					</h1>
					<div className="blog-item__meta">
						<span className="badge bg-dark me-1">
							<LocalDate value={object.createdAt} />
						</span>
						<span
							className={`badge me-1 ${
								object.hasDefaultCard ? "bg-success" : "bg-secondary"
							}`}
						>
							{object.hasDefaultCard ? "has a default card" : "no default card"}
						</span>
						{object.liveLeases > 0 && (
							<span className="badge bg-info text-dark">
								{object.liveLeases}&nbsp;live&nbsp;
								{object.liveLeases === 1 ? "lease" : "leases"}
							</span>
						)}
					</div>
				</div>
				<div className="blog-actions-ellipsis-menu">
					<span className="ellipsis-menu">
						<DropdownButton title="Options" variant="secondary">
							<Link
								href={{
									pathname: `/nfabusiness/cards/read/${id}`,
									query: {},
								}}
								className="dropdown-item btn btn-link"
							>
								View&nbsp;Cards
							</Link>
							<Link
								href={{
									pathname: `/noadmin/users/update/${id}`,
									query: {},
								}}
								className="dropdown-item btn btn-link"
							>
								View&nbsp;User
							</Link>
						</DropdownButton>
					</span>
				</div>
			</div>
		</li>
	);
};

export default Single;
