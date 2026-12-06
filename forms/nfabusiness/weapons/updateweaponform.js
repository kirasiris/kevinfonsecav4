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

const UpdateWeaponForm = ({ token = "", auth = {}, object = {} }) => {
	const router = useRouter();

	const initialFiles =
		Array.isArray(object?.data?.files) && object.data.files.length > 0
			? object.data.files
			: [""];

	const [rawFiles, setRawFiles] = useState({
		files: initialFiles,
	});

	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLeaving, startLeaving] = useTransition();
	const [error, setError] = useState("");

	const { files } = rawFiles;

	const handleAddFile = () => {
		setRawFiles({
			...rawFiles,
			files: [...files, ""],
		});
	};

	const handleRemoveFile = (index) => {
		const newFiles = files.filter((_, i) => i !== index);
		setRawFiles({
			...rawFiles,
			files: newFiles,
		});
	};

	const handleChange = (index, value) => {
		const newFiles = [...files];
		newFiles[index] = value;
		setRawFiles({
			...rawFiles,
			files: newFiles,
		});
	};

	const handleReset = () => {
		setError("");
		setRawFiles({ files: initialFiles });
	};

	const upgradeWeapon = async (e) => {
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
			nfaClassification: formData.get("nfaClassification"),
			text: formData.get("text"),
			tags: JSON.parse(formData.get("text_hashtags") || "[]"),
			files: formData
				.getAll("files[]")
				.map((url) => url.trim())
				.filter(Boolean),
		};

		submittingRef.current = true;
		setIsSubmitting(true);
		setError("");

		const res = await safeFetch(
			`/noadmin/weapons/${object?.data?._id}`,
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
			setError(actionMessage(res, "Could not update the weapon"));
			shakeElement(form);
			return;
		}
		toast.success("Weapon updated");
		startLeaving(() => router.push(`/nfabusiness/weapons`));
	};

	return (
		<form
			key={object?.data?._id}
			className="row"
			onSubmit={upgradeWeapon}
			onReset={handleReset}
		>
			<div className="col">
				<div className="row">
					<div className="col">
						<label htmlFor="manufacturer" className="form-label">
							Manufacturer
						</label>
						<input
							id="manufacturer"
							name="manufacturer"
							defaultValue={object?.data?.manufacturer}
							type="text"
							className="form-control mb-3"
							required
							placeholder="Ruger"
						/>
					</div>
					<div className="col">
						<label htmlFor="title" className="form-label">
							Model / Title
						</label>
						<input
							id="title"
							name="title"
							defaultValue={object?.data?.title}
							type="text"
							className="form-control mb-3"
							required
							placeholder="M4A1"
						/>
					</div>
					<div className="col">
						<label htmlFor="type" className="form-label">
							Type
						</label>
						<select
							id="type"
							name="type"
							defaultValue={object?.data?.type}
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
					</div>
				</div>
				<div className="row">
					<div className="col">
						<label htmlFor="caliber" className="form-label">
							Caliber
						</label>
						<input
							id="caliber"
							name="caliber"
							defaultValue={object?.data?.caliber}
							type="text"
							className="form-control mb-3"
							required
							placeholder="5.56x45mm NATO"
						/>
					</div>
					<div className="col">
						<label htmlFor="serialNumber" className="form-label">
							Serial Number
						</label>
						<input
							id="serialNumber"
							name="serialNumber"
							defaultValue={object?.data?.serialNumber}
							type="text"
							className="form-control mb-3"
							placeholder="COL123456"
						/>
					</div>
					<div className="col">
						<label htmlFor="nfaClassification" className="form-label">
							NFA Classification
						</label>
						<select
							id="nfaClassification"
							name="nfaClassification"
							defaultValue={object?.data?.nfaClassification}
							className="form-select mb-3"
							required
						>
							<option value="none">Choose an option</option>
							<option value="short-barrel-rifle">Short Barrel Rifle</option>
							<option value="short-barrel-shotgun">Short Barrel Shotgun</option>
							<option value="supressor">Supressor</option>
							<option value="any-other-weapon">Any Other Weapon</option>
							<option value="destructive-device">Destructive Device</option>
							<option value="machine-gun">Machine Gun</option>
						</select>
					</div>
				</div>
				<label htmlFor="files" className="form-label">
					Files (File URLs)
				</label>
				{files.map((file, index) => (
					<div key={index} className="d-flex mb-3">
						<input
							id={`file-${index}`}
							name="files[]"
							value={file}
							type="text"
							className="form-control me-2"
							onChange={(e) => handleChange(index, e.target.value)}
							placeholder="Enter file URL"
						/>
						<button
							type="button"
							className="btn btn-danger"
							onClick={() => handleRemoveFile(index)}
							disabled={files.length === 1}
						>
							Remove
						</button>
					</div>
				))}
				<button
					type="button"
					className="btn btn-secondary mb-3 w-100"
					onClick={handleAddFile}
				>
					Add File
				</button>
				<label htmlFor="text" className="form-label">
					Message
				</label>
				<MyTextArea
					auth={auth}
					token={token}
					id="text"
					name="text"
					defaultValue={object?.data?.text}
					onModel="Weapon"
					advancedTextEditor={false}
					customPlaceholder="No description"
					charactersLimit={99999}
					isRequired={false}
				/>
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

export default UpdateWeaponForm;
