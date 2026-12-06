"use client";
import { useRef, useState, useTransition } from "react";
import { toast } from "react-toastify";
import { useRouter } from "next/navigation";
import { isFailure, safeFetch } from "@/helpers/filemanagerhelpers";
import MyTextArea from "@/components/global/myfinaltextarea";
import FormButtons from "@/components/global/formbuttons";
import { useIsMounted } from "@/components/global/filemanagerui";
import {
	actionMessage,
	shakeElement,
} from "@/components/global/actionfeedback";

const CreateAcquisitionDisposalForm = ({ token = "", auth = {} }) => {
	const router = useRouter();
	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLeaving, startLeaving] = useTransition();
	const [error, setError] = useState("");

	const addAcquisitionDisposal = async (e) => {
		e.preventDefault();
		if (submittingRef.current) return;
		const form = e.target;
		const formData = new FormData(form);

		const rawFormData = {
			manufacturer: formData.get("manufacturer"),
			title: formData.get("title"),
			type: formData.get("type"),
			caliber: formData.get("caliber"),
			serialNumber: formData.get("serialNumber"),
			fromWhomReceived: formData.get("fromWhomReceived"),
			name: formData.get("name"),
			email: formData.get("email"),
			address: formData.get("address"),
			fee: formData.get("fee"),
			delivery: {
				trackingCompany: formData.get("trackingCompany"),
				trackingNumber: formData.get("trackingNumber"),
			},
			text: formData.get("text"),
			mentions: JSON.parse(formData.get("text_users") || "[]"),
			tags: JSON.parse(formData.get("text_hashtags") || "[]"),
			files: {
				extras: JSON.parse(formData.get("text_files") || "[]"),
			},
			status: formData.get("status"),
			orderingNumber: formData.get("orderingNumber"),
		};

		submittingRef.current = true;
		setIsSubmitting(true);
		setError("");

		const res = await safeFetch(
			`/noadmin/weaponacquisitionsdisposals`,
			"POST",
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
			setError(
				actionMessage(
					res,
					"Could not create the weapon acquisition and disposal",
				),
			);
			shakeElement(form);
			return;
		}
		toast.success("Weapon acquistion and disposal created");
		startLeaving(() => router.push(`/nfabusiness/acquisitionsdisposals`));
	};

	return (
		<form
			className="row"
			onSubmit={addAcquisitionDisposal}
			onReset={() => setError("")}
		>
			<div className="col-lg-6">
				<h6 className="display-6">Description</h6>
				<label htmlFor="manufacturer" className="form-label">
					Manufacturer and/or Importer
				</label>
				<input
					id="manufacturer"
					name="manufacturer"
					defaultValue=""
					type="text"
					className="form-control mb-3"
					required
					placeholder="Ruger"
				/>
				<label htmlFor="title" className="form-label">
					Model
				</label>
				<input
					id="title"
					name="title"
					defaultValue=""
					type="text"
					className="form-control mb-3"
					required
					placeholder="M4A1"
				/>
				<label htmlFor="type" className="form-label">
					Type
				</label>
				<select
					id="type"
					name="type"
					defaultValue=""
					className="form-select mb-3"
					required
				>
					<option value="none">Choose an option</option>
					<option value="rifle">Rifle</option>
					<option value="shotgun">Shotgun</option>
					<option value="pistol">Pistol</option>
					<option value="supressor">Supressor</option>
					<option value="short-barrel-rifle">Short Barrel Rifle</option>
					<option value="short-barrel-shotgun">Short Barrel Shotgun</option>
					<option value="any-other-weapon">Any Other Weapon</option>
					<option value="destructive-device">Destructive Device</option>
					<option value="machine-gun">Machine Gun</option>
				</select>
				<label htmlFor="caliber" className="form-label">
					Caliber
				</label>
				<input
					id="caliber"
					name="caliber"
					defaultValue=""
					type="text"
					className="form-control mb-3"
					required
					placeholder="5.56x45mm NATO"
				/>
				<label htmlFor="serialNumber" className="form-label">
					Serial Number
				</label>
				<input
					id="serialNumber"
					name="serialNumber"
					defaultValue=""
					type="text"
					className="form-control mb-3"
					placeholder="COL123456"
				/>
			</div>
			<div className="col-lg-6">
				<h6 className="display-6">Receipt</h6>
				<label htmlFor="fromWhomReceived" className="form-label">
					From Whom Received
				</label>
				<input
					id="fromWhomReceived"
					name="fromWhomReceived"
					defaultValue=""
					type="text"
					className="form-control"
					required
					placeholder="Shootsmart"
				/>
				<small className="mb-3">
					Name and Address or Name and License Number &quot;FFL&quot;
				</small>
				<h6 className="display-6">Disposal</h6>
				<label htmlFor="name" className="form-label">
					Name
				</label>
				<input
					id="name"
					name="name"
					defaultValue=""
					type="text"
					className="form-control mb-3"
					required
					placeholder="John Doe"
				/>
				<label htmlFor="email" className="form-label">
					Email
				</label>
				<input
					id="email"
					name="email"
					defaultValue=""
					type="email"
					className="form-control mb-3"
					placeholder="john@doe.com"
				/>
				<div className="mb-3">
					<label htmlFor="address" className="form-label">
						Address
					</label>
					<input
						id="address"
						name="address"
						defaultValue=""
						type="text"
						className="form-control"
						required
						placeholder=""
					/>
					<small>
						Or Form 4473 Serial Number if Forms 4473 Filed Numerically
					</small>
				</div>
				<label htmlFor="fee" className="form-label">
					Fee
				</label>
				<input
					id="fee"
					name="fee"
					defaultValue=""
					type="text"
					className="form-control"
					required
					placeholder="$10"
				/>
			</div>
			<h6 className="display-6">Delivery Information</h6>
			<div className="col-lg-6">
				<label htmlFor="trackingCompany" className="form-label">
					Tracking Company
				</label>
				<select
					id="trackingCompany"
					name="trackingCompany"
					defaultValue="none"
					className="form-select mb-3"
				>
					<option value="none">None</option>
					<option value="usps">USPS</option>
					<option value="ups">UPS</option>
					<option value="fedex">FedEx</option>
				</select>
			</div>
			<div className="col-lg-6">
				<label htmlFor="trackingNumber" className="form-label">
					Tracking Number
				</label>
				<input
					id="trackingNumber"
					name="trackingNumber"
					defaultValue=""
					type="text"
					className="form-control"
					required
					placeholder="1234567890"
				/>
				<small className="mb-3">
					Use&nbsp;
					<a
						href="https://www.ups.com/track?trackNums=&loc=en_US&requester=ST"
						className="btn btn-link btn-sm"
						target="_blank"
						rel="noreferrer noopener"
					>
						UPS
					</a>
					&nbsp;or&nbsp;
					<a
						href="https://www.fedex.com/en-us/tracking.html"
						className="btn btn-link btn-sm"
						target="_blank"
						rel="noreferrer noopener"
					>
						FedEx
					</a>
				</small>
			</div>
			<div className="col">
				<label htmlFor="text" className="form-label">
					Notes
				</label>
				<MyTextArea
					auth={auth}
					token={token}
					id="text"
					name="text"
					defaultValue="No description..."
					onModel="Weapon"
					advancedTextEditor={false}
					customPlaceholder="No description"
					charactersLimit={99999}
					isRequired={false}
				/>
				<div className="row mb-3">
					<div className="col">
						<label htmlFor="status" className="form-label">
							Status
						</label>
						<select
							id="status"
							name="status"
							defaultValue="pending"
							className="form-select"
							required
						>
							<option value={`pending`}>Pending</option>
							<option value={`fbidenied`}>FBI Denied</option>
							<option value={`acquired`}>Acquired</option>
							<option value={`disposed`}>Disposed</option>
						</select>
					</div>
					<div className="col">
						<label htmlFor="orderingNumber" className="form-label">
							FFL Transfer
						</label>
						<input
							id="orderingNumber"
							name="orderingNumber"
							defaultValue=""
							type="number"
							className="form-control"
							required
							placeholder="1"
						/>
					</div>
				</div>
				{error && (
					<div className="alert alert-danger py-2 px-3 mb-3 small" role="alert">
						{error}
					</div>
				)}
				<FormButtons pending={isSubmitting || isLeaving} />
			</div>
		</form>
	);
};

export default CreateAcquisitionDisposalForm;
