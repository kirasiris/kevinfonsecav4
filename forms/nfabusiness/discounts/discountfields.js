"use client";
import { useState, useSyncExternalStore } from "react";

const POST_TYPES = [
	{ value: "product", label: "Products" },
	{ value: "realestate", label: "Real estates" },
	{ value: "course", label: "Courses" },
];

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

const inputValue = (value, timeZone) => {
	if (!value) return "";
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return "";
	return timeZone === "UTC"
		? date.toISOString().slice(0, 16)
		: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
				date.getDate(),
			)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const dollarsFrom = (cents) => ((Number(cents) || 0) / 100).toFixed(2);

const DiscountFields = ({ object = {} }) => {
	const timeZone = useDisplayTimeZone();
	const [type, setType] = useState(object?.type || "percentage");
	// Null until the shop types a date of its own, so the saved one can move
	// from UTC to the viewer's zone on hydration without being overwritten
	const [startsAt, setStartsAt] = useState(null);
	const [endsAt, setEndsAt] = useState(null);

	const startsAtValue = startsAt ?? inputValue(object?.startsAt, timeZone);
	const endsAtValue = endsAt ?? inputValue(object?.endsAt, timeZone);

	const chosenPostTypes = object?.appliesToPostTypes || [];
	const isPercentage = type === "percentage";

	return (
		<>
			<div className="row">
				<div className="col-md-4">
					<label htmlFor="code" className="form-label">
						Code
					</label>
					<input
						id="code"
						name="code"
						defaultValue={object?.code || ""}
						type="text"
						className="form-control mb-3 text-uppercase"
						placeholder="SUMMER10"
						autoComplete="off"
						required
					/>
				</div>
				<div className="col-md-8">
					<label htmlFor="title" className="form-label">
						Title
					</label>
					<input
						id="title"
						name="title"
						defaultValue={object?.title || "Untitled"}
						type="text"
						className="form-control mb-3"
						placeholder=""
					/>
				</div>
			</div>
			<label htmlFor="description" className="form-label">
				Description
			</label>
			<textarea
				id="description"
				name="description"
				defaultValue={object?.description || ""}
				className="form-control mb-3"
				rows={3}
				maxLength={500}
				placeholder="What this code is for"
			/>
			<div className="row">
				<div className="col-md-4">
					<label htmlFor="type" className="form-label">
						Type
					</label>
					<select
						id="type"
						name="type"
						value={type}
						onChange={(e) => setType(e.target.value)}
						className="form-select mb-3"
					>
						<option value="percentage">A percentage off</option>
						<option value="fixed">An amount off</option>
					</select>
				</div>
				<div className="col-md-4">
					<label htmlFor="value" className="form-label">
						{isPercentage ? "How many percent" : "How much comes off"}
					</label>
					<div className="input-group mb-3">
						{!isPercentage && <span className="input-group-text">$</span>}
						<input
							id="value"
							name="value"
							defaultValue={
								object?.type === "fixed"
									? dollarsFrom(object?.value)
									: (object?.value ?? 10)
							}
							type="number"
							inputMode="decimal"
							step={isPercentage ? "1" : "0.01"}
							min="0"
							max={isPercentage ? "100" : undefined}
							className="form-control"
							required
						/>
						{isPercentage && <span className="input-group-text">%</span>}
					</div>
				</div>
				<div className="col-md-4">
					<label htmlFor="currency" className="form-label">
						Currency
					</label>
					<input
						id="currency"
						name="currency"
						defaultValue={object?.currency || "usd"}
						type="text"
						className="form-control mb-3"
						maxLength={3}
					/>
				</div>
			</div>
			<div className="row">
				<div className="col-md-6">
					<label htmlFor="minSubtotal" className="form-label">
						Only on carts over
					</label>
					<div className="input-group mb-3">
						<span className="input-group-text">$</span>
						<input
							id="minSubtotal"
							name="minSubtotal"
							defaultValue={dollarsFrom(object?.minSubtotalInCents)}
							type="number"
							inputMode="decimal"
							step="0.01"
							min="0"
							className="form-control"
						/>
					</div>
				</div>
				<div className="col-md-6">
					<label htmlFor="maxDiscount" className="form-label">
						Never take off more than&nbsp;
						<span className="text-body-secondary">(0 for no cap)</span>
					</label>
					<div className="input-group mb-3">
						<span className="input-group-text">$</span>
						<input
							id="maxDiscount"
							name="maxDiscount"
							defaultValue={dollarsFrom(object?.maxDiscountInCents)}
							type="number"
							inputMode="decimal"
							step="0.01"
							min="0"
							className="form-control"
						/>
					</div>
				</div>
			</div>
			<div className="row">
				<div className="col-md-6">
					<label htmlFor="maxRedemptions" className="form-label">
						How many times in total&nbsp;
						<span className="text-body-secondary">(0 for no limit)</span>
					</label>
					<input
						id="maxRedemptions"
						name="maxRedemptions"
						defaultValue={object?.maxRedemptions ?? 0}
						type="number"
						step="1"
						min="0"
						className="form-control mb-3"
					/>
				</div>
				<div className="col-md-6">
					<label htmlFor="maxRedemptionsPerUser" className="form-label">
						How many times per buyer&nbsp;
						<span className="text-body-secondary">(0 for no limit)</span>
					</label>
					<input
						id="maxRedemptionsPerUser"
						name="maxRedemptionsPerUser"
						defaultValue={object?.maxRedemptionsPerUser ?? 1}
						type="number"
						step="1"
						min="0"
						className="form-control mb-3"
					/>
				</div>
			</div>
			<div className="row">
				<div className="col-md-6">
					<label htmlFor="startsAt" className="form-label">
						Works from
					</label>
					<input
						id="startsAt"
						name="startsAt"
						value={startsAtValue}
						onChange={(e) => setStartsAt(e.target.value)}
						type="datetime-local"
						className="form-control mb-3"
					/>
				</div>
				<div className="col-md-6">
					<label htmlFor="endsAt" className="form-label">
						Stops working&nbsp;
						<span className="text-body-secondary">(optional)</span>
					</label>
					<input
						id="endsAt"
						name="endsAt"
						value={endsAtValue}
						onChange={(e) => setEndsAt(e.target.value)}
						type="datetime-local"
						className="form-control mb-3"
					/>
				</div>
			</div>
			<fieldset className="mb-3">
				<legend className="form-label">
					What it works on&nbsp;
					<span className="text-body-secondary">
						(none ticked means everything)
					</span>
				</legend>
				{POST_TYPES.map((postType) => (
					<div className="form-check form-check-inline" key={postType.value}>
						<input
							className="form-check-input"
							type="checkbox"
							id={`appliesTo-${postType.value}`}
							name="appliesToPostTypes"
							value={postType.value}
							defaultChecked={chosenPostTypes.includes(postType.value)}
						/>
						<label
							className="form-check-label"
							htmlFor={`appliesTo-${postType.value}`}
						>
							{postType.label}
						</label>
					</div>
				))}
			</fieldset>
			<div className="row">
				<div className="col-md-6">
					<label htmlFor="allowGuests" className="form-label">
						Can guests use it?
					</label>
					<select
						id="allowGuests"
						name="allowGuests"
						defaultValue={`${object?.allowGuests ?? true}`}
						className="form-select mb-3"
					>
						<option value="true">Yes</option>
						<option value="false">Only accounts</option>
					</select>
				</div>
				<div className="col-md-6">
					<label htmlFor="active" className="form-label">
						Is it switched on?
					</label>
					<select
						id="active"
						name="active"
						defaultValue={`${object?.active ?? true}`}
						className="form-select mb-3"
					>
						<option value="true">Yes</option>
						<option value="false">No</option>
					</select>
				</div>
			</div>
		</>
	);
};

export default DiscountFields;
