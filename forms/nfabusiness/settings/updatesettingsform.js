"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { isFailure, safeFetch } from "@/helpers/filemanagerhelpers";
import FormButtons from "@/components/global/formbuttons";
import LocalDate from "@/components/global/localdate";
import {
	actionMessage,
	shakeElement,
	useIsMounted,
} from "@/components/global/actionfeedback";

// A checkbox posts "on" or nothing at all, and the API tells a false apart
// from a field that was left out, so every switch is sent as a real boolean
const switchOf = (formData, name) => formData.get(name) === "on";

const numberOf = (formData, name) => `${formData.get(name) ?? ""}`.trim();

const UpdateSettingsForm = ({ token = {}, auth = {}, object = {} }) => {
	const router = useRouter();
	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [error, setError] = useState("");

	const settings = object?.data || {};
	const store = settings?.store || {};
	const developerApi = settings?.developerApi || {};
	const loadError = isFailure(object)
		? actionMessage(object, "Could not read the settings")
		: "";

	const updateSettings = async (e) => {
		e.preventDefault();
		if (submittingRef.current) return;
		const form = e.target;
		const formData = new FormData(form);

		const rawFormData = {
			store: {
				feePercent: numberOf(formData, "feePercent"),
				feeMode: formData.get("feeMode"),
				unitedStatesOnly: switchOf(formData, "unitedStatesOnly"),
				blockUnknownCountry: switchOf(formData, "blockUnknownCountry"),
			},
			developerApi: {
				enabled: switchOf(formData, "enabled"),
				freeRequestLimit: numberOf(formData, "freeRequestLimit"),
				windowHours: numberOf(formData, "windowHours"),
				cooldownHours: numberOf(formData, "cooldownHours"),
				maxTokensPerDeveloper: numberOf(formData, "maxTokensPerDeveloper"),
				requireEmailConfirmed: switchOf(formData, "requireEmailConfirmed"),
			},
		};

		submittingRef.current = true;
		setIsSubmitting(true);
		setError("");

		const res = await safeFetch(
			`/noadmin/platformsettings`,
			"PUT",
			"no-cache",
			rawFormData,
			undefined,
			false,
			false,
		);

		submittingRef.current = false;
		if (!isMountedRef.current) return;
		setIsSubmitting(false);

		if (isFailure(res)) {
			setError(actionMessage(res, "Could not save the settings"));
			shakeElement(form);
			return;
		}
		toast.success(`Settings saved`);
		router.refresh();
	};

	if (loadError) {
		return (
			<div className="alert alert-danger rounded-0 m-0 border-0" role="alert">
				{loadError}
			</div>
		);
	}

	return (
		<form
			className="row"
			onSubmit={updateSettings}
			onReset={() => setError("")}
		>
			<div className="col">
				<div className="card rounded-0 mb-3">
					<div className="card-header">Store</div>
					<div className="card-body">
						<label htmlFor="feePercent" className="form-label">
							What the platform keeps of every sale
						</label>
						<div className="input-group mb-1">
							<input
								id="feePercent"
								name="feePercent"
								defaultValue={store?.feePercent ?? 3}
								type="number"
								className="form-control rounded-0"
								min={0}
								max={100}
								step="0.01"
								required
							/>
							<span className="input-group-text rounded-0">%</span>
						</div>
						<div className="form-text mb-3">
							Charged as the application fee on each order, so it lands in the
							platform&apos;s own Stripe account rather than the seller&apos;s.
							Rent is charged the same percentage.
						</div>
						<label htmlFor="feeMode" className="form-label">
							Who pays it
						</label>
						<select
							id="feeMode"
							name="feeMode"
							defaultValue={store?.feeMode || "added"}
							className="form-select rounded-0 mb-1"
						>
							<option value="added">The buyer, on top of the basket</option>
							<option value="included">
								The seller, out of what they are paid
							</option>
						</select>
						<div className="form-text mb-3">
							Either way the same amount reaches the platform. This only decides
							whether the fee shows up as a line on the buyer&apos;s total.
						</div>
						<div className="form-check form-switch mb-1">
							<input
								id="unitedStatesOnly"
								name="unitedStatesOnly"
								type="checkbox"
								className="form-check-input"
								defaultChecked={store?.unitedStatesOnly !== false}
							/>
							<label htmlFor="unitedStatesOnly" className="form-check-label">
								Sell inside the United States only
							</label>
						</div>
						<div className="form-text mb-3">
							Closes every store route to a request from outside the country and
							refuses any order whose address is not in one of the fifty states.
						</div>
						<div className="form-check form-switch mb-1">
							<input
								id="blockUnknownCountry"
								name="blockUnknownCountry"
								type="checkbox"
								className="form-check-input"
								defaultChecked={store?.blockUnknownCountry === true}
							/>
							<label htmlFor="blockUnknownCountry" className="form-check-label">
								Also refuse a request whose country we could not work out
							</label>
						</div>
						<div className="form-text">
							Leave this off unless every request reaches the API through a
							proxy that adds a country header. The address on the order is
							checked either way.
						</div>
					</div>
				</div>
				<div className="card rounded-0 mb-3">
					<div className="card-header">Developer API</div>
					<div className="card-body">
						<div className="form-check form-switch mb-1">
							<input
								id="enabled"
								name="enabled"
								type="checkbox"
								className="form-check-input"
								defaultChecked={developerApi?.enabled !== false}
							/>
							<label htmlFor="enabled" className="form-check-label">
								Let registered users become developers
							</label>
						</div>
						<div className="form-text mb-3">
							Turning this off stops new tokens being issued and turns away
							every call made with one. Our own websites are unaffected.
						</div>
						<label htmlFor="freeRequestLimit" className="form-label">
							Requests a developer with no paid plan may make per window
						</label>
						<input
							id="freeRequestLimit"
							name="freeRequestLimit"
							defaultValue={developerApi?.freeRequestLimit ?? 500}
							type="number"
							className="form-control rounded-0 mb-3"
							min={0}
							step="1"
							required
						/>
						<label htmlFor="windowHours" className="form-label">
							How long a window lasts, in hours
						</label>
						<input
							id="windowHours"
							name="windowHours"
							defaultValue={developerApi?.windowHours ?? 24}
							type="number"
							className="form-control rounded-0 mb-1"
							min={1}
							max={8760}
							step="1"
							required
						/>
						<div className="form-text mb-3">
							Requests are counted inside it, and the count starts again when it
							ends.
						</div>
						<label htmlFor="cooldownHours" className="form-label">
							Extra wait after a token runs its window out, in hours
						</label>
						<input
							id="cooldownHours"
							name="cooldownHours"
							defaultValue={developerApi?.cooldownHours ?? 0}
							type="number"
							className="form-control rounded-0 mb-1"
							min={0}
							max={720}
							step="1"
							required
						/>
						<div className="form-text mb-3">
							Zero lets the developer back in as soon as the window rolls over.
							Anything more makes running out cost them time.
						</div>
						<label htmlFor="maxTokensPerDeveloper" className="form-label">
							Websites one developer may register
						</label>
						<input
							id="maxTokensPerDeveloper"
							name="maxTokensPerDeveloper"
							defaultValue={developerApi?.maxTokensPerDeveloper ?? 5}
							type="number"
							className="form-control rounded-0 mb-1"
							min={1}
							max={100}
							step="1"
							required
						/>
						<div className="form-text mb-3">
							One live token each. Replacing a token does not count against
							this.
						</div>
						<div className="form-check form-switch mb-1">
							<input
								id="requireEmailConfirmed"
								name="requireEmailConfirmed"
								type="checkbox"
								className="form-check-input"
								defaultChecked={developerApi?.requireEmailConfirmed !== false}
							/>
							<label
								htmlFor="requireEmailConfirmed"
								className="form-check-label"
							>
								Only confirmed email addresses may register as developers
							</label>
						</div>
						<div className="form-text">
							A developer who can not be contacted about what their token is
							doing is a developer nobody can warn.
						</div>
					</div>
				</div>
			</div>
			<div className="col-lg-3">
				<div className="card rounded-0 mb-3">
					<div className="card-header">Where these are used</div>
					<ul className="list-group list-group-flush">
						<li className="list-group-item">
							Checkout, carts and discount quotes price the fee from here.
						</li>
						<li className="list-group-item">
							Every secret token is counted against the window and limits here,
							unless a token has its own limit on the{" "}
							<span className="text-nowrap">API tokens</span> page.
						</li>
						<li className="list-group-item">
							A paid plan&apos;s own allowance is the membership&apos;s number
							of requests, which beats the free one above.
						</li>
						{settings?.updatedAt && (
							<li className="list-group-item">
								Last saved&nbsp;
								<LocalDate value={settings.updatedAt} />
							</li>
						)}
					</ul>
				</div>
				{error && (
					<div className="alert alert-danger py-2 px-3 mb-3 small" role="alert">
						{error}
					</div>
				)}
				<FormButtons pending={isSubmitting} />
			</div>
		</form>
	);
};

export default UpdateSettingsForm;
