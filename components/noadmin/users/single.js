"use client";
import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import DropdownButton from "react-bootstrap/DropdownButton";
import LocalDate from "@/components/global/localdate";
import DeleteModal from "@/components/global/deletemodal";
import {
	actionFailed,
	flashElement,
	shakeElement,
	useRowMotion,
} from "@/components/global/actionfeedback";

const ROLE_TONES = {
	founder: "primary",
	banned: "danger",
	suspended: "danger",
};

const chipClass = (tone) =>
	`badge rounded-pill fw-medium border bg-${tone}-subtle text-${tone}-emphasis border-${tone}-subtle`;

const AVATAR_SIZE = 44;

const initialsOf = (name) =>
	name
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((word) => word[0].toUpperCase())
		.join("") || "?";

const StripeId = ({ label, value }) => (
	<div className="d-flex flex-column flex-sm-row column-gap-3">
		<dt
			className="flex-shrink-0 fw-normal text-body-secondary"
			style={{ width: "7.5rem" }}
		>
			{label}
		</dt>
		<dd className="mb-0 text-break" style={{ minWidth: 0 }}>
			{value ? (
				<span className="font-monospace text-body-emphasis">{value}</span>
			) : (
				<span className="fst-italic text-body-secondary">Not assigned</span>
			)}
		</dd>
	</div>
);

const Single = ({
	object = {},
	handleAssignStripeCustomerId = () => {},
	handleAssignStripeAccountId = () => {},
	handleAssignStripeId = () => {},
	handleUpdateStripeSellerAccount = () => {},
	handleAssignStripeOnBoardingLink = () => {},
	handleAssignReferralCode = () => {},
	handleDelete = () => {},
	isAssigningStripeCustomerId = false,
	isAssigningStripeAccountId = false,
	isAssigningStripeId = false,
	isUpdatingStripeSellerAccount = false,
	isAssigningStripeOnBoardingLink = false,
	isAssigningReferralCode = false,
	isDeleting = false,
	leaving = false,
	entering = false,
	onLeft = () => {},
	onEntered = () => {},
	onDeleted = () => {},
}) => {
	const rowRef = useRef(null);
	const id = object._id;
	const name = object.name || object.username || "Unnamed user";
	const roles = Array.isArray(object.role)
		? object.role
		: object.role
			? [object.role]
			: [];
	const avatarUrl = object.files?.avatar?.location?.secure_location;
	const customerId = object.stripe?.stripeCustomerId;
	const accountId = object.stripe?.stripeAccountId;

	const busyLabel =
		(isAssigningStripeCustomerId && "Assigning a Stripe customer ID") ||
		(isAssigningStripeAccountId && "Assigning a Stripe account ID") ||
		(isAssigningStripeId && "Assigning Stripe IDs") ||
		(isUpdatingStripeSellerAccount && "Updating the Stripe seller account") ||
		(isAssigningStripeOnBoardingLink && "Requesting an onboarding link") ||
		(isAssigningReferralCode && "Assigning a referral code") ||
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
			className="list-group-item py-3"
			aria-busy={isBusy || undefined}
			style={
				leaving
					? { overflow: "hidden", pointerEvents: "none" }
					: entering
						? { overflow: "hidden" }
						: undefined
			}
		>
			<div className="d-flex align-items-start gap-3">
				{avatarUrl ? (
					<Image
						src={avatarUrl}
						alt=""
						width={AVATAR_SIZE}
						height={AVATAR_SIZE}
						className="flex-shrink-0 rounded-circle object-fit-cover"
					/>
				) : (
					<span
						className="flex-shrink-0 d-inline-flex align-items-center justify-content-center rounded-circle bg-secondary-subtle text-secondary-emphasis fw-semibold small"
						style={{ width: AVATAR_SIZE, height: AVATAR_SIZE }}
						aria-hidden="true"
					>
						{initialsOf(name)}
					</span>
				)}
				<div
					className="flex-grow-1"
					style={{
						minWidth: 0,
						opacity: isBusy ? 0.55 : 1,
						transition: "opacity 150ms ease",
					}}
				>
					<div className="row g-2 align-items-center">
						<div className="col-12 col-lg-5">
							<h2 className="h6 mb-0 text-break">
								<Link
									href={{
										pathname: `/noadmin/users/update/${id}`,
										query: {},
									}}
									className="link-body-emphasis link-underline-opacity-0 link-underline-opacity-100-hover"
								>
									{name}
								</Link>
								{object.username && (
									<span className="ms-2 small fw-normal text-body-secondary">
										@{object.username}
									</span>
								)}
							</h2>
							<p className="mb-0 small text-body-secondary text-break">
								{object.email}
							</p>
							<p className="mb-0 small text-body-secondary">
								Joined <LocalDate value={object.createdAt} />
								{object.isEmailConfirmed === false && (
									<span className={`${chipClass("secondary")} ms-2`}>
										email not confirmed
									</span>
								)}
							</p>
						</div>
						<div className="col-12 col-md-5 col-lg-3">
							{roles.length > 0 && (
								<ul className="list-inline mb-0" aria-label="Roles">
									{roles.map((role) => (
										<li key={role} className="list-inline-item">
											<span
												className={chipClass(ROLE_TONES[role] || "secondary")}
											>
												{role}
											</span>
										</li>
									))}
								</ul>
							)}
						</div>
						<div className="col-12 col-md-7 col-lg-4">
							<dl className="d-flex flex-column row-gap-1 mb-0 small">
								<StripeId label="Stripe customer" value={customerId} />
								<StripeId label="Stripe seller" value={accountId} />
							</dl>
						</div>
					</div>
				</div>
				<div className="flex-shrink-0">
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
								pathname: `/noadmin/users/read/${id}`,
								query: {
									isAdmin: true,
								},
							}}
							className="dropdown-item btn btn-link"
							target="_blank"
						>
							View&nbsp;It
						</Link>
						{!customerId && (
							<button
								type="button"
								className="dropdown-item btn btn-sm"
								disabled={isBusy}
								onClick={() => run(handleAssignStripeCustomerId)}
							>
								{isAssigningStripeCustomerId ? (
									<>Assigning&hellip;</>
								) : (
									<>Assign&nbsp;Stripe&nbsp;Customer&nbsp;ID</>
								)}
							</button>
						)}
						{!accountId && (
							<button
								type="button"
								className="dropdown-item btn btn-sm"
								disabled={isBusy}
								onClick={() => run(handleAssignStripeAccountId)}
							>
								{isAssigningStripeAccountId ? (
									<>Assigning&hellip;</>
								) : (
									<>Assign&nbsp;Stripe&nbsp;Account&nbsp;ID</>
								)}
							</button>
						)}
						{!customerId && !accountId && (
							<button
								type="button"
								className="dropdown-item btn btn-sm"
								disabled={isBusy}
								onClick={() => run(handleAssignStripeId)}
							>
								{isAssigningStripeId ? (
									<>Assigning&hellip;</>
								) : (
									<>
										Assign&nbsp;Stripe&nbsp;Customer&nbsp;and&nbsp;Account&nbsp;IDs
									</>
								)}
							</button>
						)}
						{accountId && (
							<button
								type="button"
								className="dropdown-item btn btn-sm"
								disabled={isBusy}
								onClick={() => run(handleUpdateStripeSellerAccount)}
							>
								{isUpdatingStripeSellerAccount ? (
									<>Updating&hellip;</>
								) : (
									<>Update&nbsp;Stripe&nbsp;Seller&nbsp;Account</>
								)}
							</button>
						)}
						{accountId && !object.stripe?.stripeOnboardingLink && (
							<button
								type="button"
								className="dropdown-item btn btn-sm"
								disabled={isBusy}
								onClick={() => run(handleAssignStripeOnBoardingLink)}
							>
								{isAssigningStripeOnBoardingLink ? (
									<>Requesting&hellip;</>
								) : (
									<>Request&nbsp;Onboarding&nbsp;Link</>
								)}
							</button>
						)}
						<button
							type="button"
							className="dropdown-item btn btn-sm"
							disabled={isBusy}
							onClick={() => run(handleAssignReferralCode)}
						>
							{isAssigningReferralCode ? (
								<>Assigning&hellip;</>
							) : (
								<>Assign&nbsp;Referral&nbsp;Code</>
							)}
						</button>
						<hr />
						<Link
							href={{
								pathname: `/noadmin/users/update/${id}/newpassword`,
								query: {},
							}}
							className="dropdown-item btn btn-link"
						>
							Update&nbsp;Password
						</Link>
						<Link
							href={{
								pathname: `/noadmin/users/update/${id}/nfaprofilepicture`,
								query: {},
							}}
							className="dropdown-item btn btn-link"
						>
							Update&nbsp;NFA&nbsp;Profile&nbsp;Picture
						</Link>
						<hr />
						<Link
							href={{
								pathname: `/noadmin/comments/create`,
								query: {
									resourceId: id,
									onModel: `User`,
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
									onModel: `User`,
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
							itemTitle={
								object.username ? `${name} (@${object.username})` : name
							}
							disabled={isBusy}
							onDeleted={() => onDeleted(id)}
							displayText={true}
						/>
					</DropdownButton>
				</div>
			</div>
		</li>
	);
};

export default Single;
