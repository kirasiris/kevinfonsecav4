"use client";
import { useState, useSyncExternalStore } from "react";

const subscribe = () => () => {};

// The server has no zone of its own, so it writes the instant in UTC and the
// browser rewrites it in the viewer's zone once it takes over
const useDisplayTimeZone = () =>
	useSyncExternalStore(
		subscribe,
		() => undefined,
		() => "UTC",
	);

const pad = (number) => `${number}`.padStart(2, "0");

const dateValue = (value, timeZone) => {
	if (!value) return "";
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return "";
	return timeZone === "UTC"
		? date.toISOString().slice(0, 10)
		: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const dollarsFrom = (cents) => ((Number(cents) || 0) / 100).toFixed(2);

/**
 * The half of a real estate listing that depends on whether it is sold once
 * or let every month. Shared by the create and the update form, so the two
 * can never describe the same property on different terms.
 *
 * A rental's price is its rent: the API bills that amount against the
 * tenant's card every month, which is why the label changes rather than the
 * field. Compare price and "is it free" stay in the body as hidden fields
 * when renting, so the saved listing keeps the shape the API expects.
 */
const ListingFields = ({ object = {} }) => {
	const timeZone = useDisplayTimeZone();
	const [listingType, setListingType] = useState(object?.listingType || "sale");
	// Null until the agent picks a date of their own, so the saved one can move
	// from UTC to the viewer's zone on hydration without being overwritten
	const [availableFrom, setAvailableFrom] = useState(null);

	const isRental = listingType === "rent";

	const availableFromValue =
		availableFrom ?? dateValue(object?.rent?.availableFrom, timeZone);

	return (
		<>
			<div className="row">
				<div className="col-md-4">
					<label htmlFor="listingType" className="form-label">
						Listing type
					</label>
					<select
						id="listingType"
						name="listingType"
						value={listingType}
						onChange={(e) => setListingType(e.target.value)}
						className="form-select mb-3"
					>
						<option value="sale">Final sale</option>
						<option value="rent">For rent, monthly</option>
					</select>
				</div>
				<div className="col-md-4">
					<label htmlFor="price" className="form-label">
						{isRental ? "Monthly rent" : "Price"}
					</label>
					<input
						id="price"
						name="price"
						defaultValue={object?.price?.inHumanFormat ?? "0"}
						type="text"
						className="form-control mb-3"
						required
						placeholder=""
					/>
					{isRental && (
						<p className="text-small mb-3">
							Charged to the tenant&apos;s card every month. Anybody already
							renting keeps the rent they signed up to
						</p>
					)}
				</div>
				<div className="col-md-4">
					{isRental ? (
						<>
							<label htmlFor="deposit" className="form-label">
								Security deposit
							</label>
							<input
								id="deposit"
								name="deposit"
								defaultValue={dollarsFrom(object?.rent?.deposit?.inCentsFormat)}
								type="text"
								className="form-control mb-3"
								placeholder="0.00"
							/>
							<input
								type="hidden"
								name="comparePrice"
								value={object?.comparePrice?.inHumanFormat ?? "0"}
							/>
						</>
					) : (
						<>
							<label htmlFor="comparePrice" className="form-label">
								Compare Price
							</label>
							<input
								id="comparePrice"
								name="comparePrice"
								defaultValue={object?.comparePrice?.inHumanFormat ?? "0"}
								type="text"
								className="form-control"
								placeholder=""
							/>
							<p className="text-small mb-3">
								Should always be bigger than price to apply discount
							</p>
						</>
					)}
				</div>
			</div>
			{isRental && (
				<div className="row">
					<div className="col-md-4">
						<label htmlFor="leaseTermMonths" className="form-label">
							Lease term in months&nbsp;
							<span className="text-body-secondary">
								(0 for month to month)
							</span>
						</label>
						<input
							id="leaseTermMonths"
							name="leaseTermMonths"
							defaultValue={object?.rent?.leaseTermMonths ?? 12}
							type="number"
							step="1"
							min="0"
							max="120"
							className="form-control mb-3"
						/>
					</div>
					<div className="col-md-4">
						<label htmlFor="availableFrom" className="form-label">
							Available from&nbsp;
							<span className="text-body-secondary">(optional)</span>
						</label>
						<input
							id="availableFrom"
							name="availableFrom"
							value={availableFromValue}
							onChange={(e) => setAvailableFrom(e.target.value)}
							type="date"
							className="form-control mb-3"
						/>
					</div>
					<div className="col-md-4">
						<p className="form-label">Renting needs an account</p>
						<p className="text-small mb-3">
							A rental cannot be bought through the cart. The tenant signs in,
							saves a card and the rent is taken every month until the lease
							ends
						</p>
					</div>
				</div>
			)}
			<div className="row">
				<div className="col">
					{isRental ? (
						<input type="hidden" name="isFree" value="false" />
					) : (
						<>
							<label htmlFor="isFree" className="form-label">
								Is it free?
							</label>
							<select
								id="isFree"
								name="isFree"
								defaultValue={`${object?.isFree ?? true}`}
								className="form-select mb-3"
							>
								<option value={true}>Yes</option>
								<option value={false}>No</option>
							</select>
							<p className="text-small mb-3">
								If free, price will be set to zero
							</p>
						</>
					)}
				</div>
				<div className="col">
					<label htmlFor="inStock" className="form-label">
						{isRental ? "Is it leased?" : "Is it sold?"}
					</label>
					<select
						id="inStock"
						name="inStock"
						defaultValue={`${object?.inStock ?? false}`}
						className="form-select mb-3"
					>
						<option value={true}>Yes</option>
						<option value={false}>No</option>
					</select>
				</div>
			</div>
		</>
	);
};

export default ListingFields;
