"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import MyTextArea from "@/components/global/myfinaltextarea";
import FormButtons from "@/components/global/formbuttons";
import {
	fileNameOf,
	fileUrlOf,
	guessKind,
	idOf,
	isFailure,
	kindOf,
	readJsonList,
	safeFetch,
} from "@/helpers/filemanagerhelpers";
import {
	FileBrowserModal,
	useFileBrowser,
	useIsMounted,
} from "@/components/global/filemanagerui";
import {
	actionMessage,
	shakeElement,
} from "@/components/global/actionfeedback";

const FILE_KINDS = {
	image: {
		label: "Images",
		noun: "image",
		icon: "fa-image",
		query: "format_type=image",
	},
	pdf: { label: "PDFs", noun: "PDF", icon: "fa-file-pdf", query: "format=pdf" },
};

const displayKindOf = (value) => value.kind || guessKind(value.url);
const pickerKindOf = (value) =>
	displayKindOf(value) === "pdf" ? "pdf" : "image";

const FIELD_LABELS = {
	credentialURL: "Credential Copy",
};

const FIELDS = ["credentialURL"];

const EMPTY_FIELD = { url: "", id: "", name: "", kind: "" };

const normalizeFileValue = (raw) => {
	if (!raw || typeof raw !== "object") return EMPTY_FIELD;
	return {
		url: fileUrlOf(raw),
		id: raw._id ? String(raw._id) : "",
		name: fileNameOf(raw),
		kind: kindOf(raw),
	};
};

const hydrateFields = (data) => ({
	credentialURL: normalizeFileValue(data && data.credentialURL),
});

const toDateInput = (value) =>
	value ? new Date(value).toLocaleDateString("en-CA", { timeZone: "UTC" }) : "";

const UpdateCertificateForm = ({
	token = {},
	auth = {},
	object = {},
	params = {},
}) => {
	const router = useRouter();
	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);

	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLeaving, startLeaving] = useTransition();
	const [error, setError] = useState("");

	const certificateId = object?.data?._id;

	const [files, setFiles] = useState(() => hydrateFields(object?.data));

	const fileBrowser = useFileBrowser({ kinds: FILE_KINDS });
	const [fileTarget, setFileTarget] = useState("");

	useEffect(() => {
		if (!object?.data) return;
		setFiles(hydrateFields(object.data));
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [certificateId]);

	const openFileManager = (target) => {
		setFileTarget(target);
		fileBrowser.openFileManager(
			files[target].url ? pickerKindOf(files[target]) : undefined,
		);
	};

	const applyFile = (item) => {
		if (!item || !fileTarget) return;
		setFiles((prev) => ({
			...prev,
			[fileTarget]: {
				url: fileUrlOf(item),
				id: idOf(item),
				name: fileNameOf(item),
				kind: kindOf(item),
			},
		}));
		fileBrowser.closeFileManager();
		setFileTarget("");
	};

	const setFieldUrl = (field, url) => {
		setFiles((prev) => ({ ...prev, [field]: { ...EMPTY_FIELD, url } }));
	};

	const clearField = (field) => {
		setFiles((prev) => ({ ...prev, [field]: EMPTY_FIELD }));
	};

	const resetField = (field) => {
		const original = normalizeFileValue(object?.data?.[field]);
		setFiles((prev) => ({ ...prev, [field]: original }));
	};

	const isDirty = (field) => {
		const original = normalizeFileValue(object?.data?.[field]);
		return files[field].id !== original.id || files[field].url !== original.url;
	};

	const upgradeCertificate = async (e) => {
		e.preventDefault();
		if (submittingRef.current) return;
		const form = e.target;

		const typedOnly = FIELDS.filter((f) => files[f].url && !files[f].id);
		if (typedOnly.length) {
			setError(
				`Pick ${typedOnly
					.map((f) => FIELD_LABELS[f])
					.join(", ")} from Files — a typed location has no file id to save`,
			);
			shakeElement(form);
			return;
		}

		const formData = new FormData(form);

		const rawFormData = {
			name: formData.get("name"),
			organization: formData.get("organization"),
			from: formData.get("from"),
			to: formData.get("to"),
			current: formData.get("current"),
			credentialId: formData.get("credentialId"),
			credentialURL: formData.get("credentialURLId"),
			text: formData.get("text"),
			mentions: readJsonList(formData, "text_users"),
			tags: readJsonList(formData, "text_hashtags"),
		};

		submittingRef.current = true;
		setIsSubmitting(true);
		setError("");

		const res = await safeFetch(
			`/noadmin/companies/${params.id}/certificates/${certificateId}`,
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
			setError(actionMessage(res, "Could not update the certificate"));
			shakeElement(form);
			return;
		}
		toast.success(`Certificate updated`);
		startLeaving(() => router.push(`/nfabusiness/companies/read/${params.id}`));
	};

	const resetCertificate = () => {
		setError("");
		setFiles(hydrateFields(object?.data));
	};

	const fileField = (field) => {
		const value = files[field];
		const kind = displayKindOf(value);
		return (
			<>
				<label htmlFor={field} className="form-label">
					{FIELD_LABELS[field]}
				</label>
				<div className="input-group mb-1">
					<input
						id={field}
						name={field}
						value={value.url}
						onChange={(e) => setFieldUrl(field, e.target.value)}
						type="text"
						className="form-control"
						placeholder="Pick a file from Files"
					/>
					<button
						type="button"
						className="btn btn-secondary"
						onClick={() => openFileManager(field)}
						title={"Pick " + FIELD_LABELS[field] + " from files"}
					>
						<i className="fa-solid fa-folder-open me-1" aria-hidden="true" />
						Files
					</button>
					{isDirty(field) && (
						<button
							type="button"
							className="btn btn-outline-secondary"
							onClick={() => resetField(field)}
							title={"Undo " + FIELD_LABELS[field] + " change"}
						>
							<i
								className="fa-solid fa-rotate-left align-middle"
								aria-hidden="true"
							/>
							<span className="visually-hidden">
								{"Undo " + FIELD_LABELS[field] + " change"}
							</span>
						</button>
					)}
					{(value.url || value.id) && (
						<button
							type="button"
							className="btn btn-outline-secondary"
							onClick={() => clearField(field)}
							title={"Clear " + FIELD_LABELS[field]}
						>
							<i
								className="fa-solid fa-xmark align-middle"
								aria-hidden="true"
							/>
							<span className="visually-hidden">
								{"Clear " + FIELD_LABELS[field]}
							</span>
						</button>
					)}
				</div>
				<input type="hidden" name={field + "Id"} value={value.id} readOnly />
				{value.url ? (
					<div className="d-flex align-items-center gap-2 mb-3 small text-body-secondary">
						{kind === "image" ? (
							<img
								src={value.url || "/placeholder.svg"}
								alt=""
								width={32}
								height={32}
								className="rounded border"
								style={{ objectFit: "cover" }}
							/>
						) : (
							<i
								className={
									"fa-solid " + (kind === "pdf" ? "fa-file-pdf" : "fa-file")
								}
								aria-hidden="true"
							/>
						)}
					</div>
				) : (
					<div className="mb-3 small text-body-secondary">No file selected</div>
				)}
			</>
		);
	};

	return (
		<>
			<form
				key={certificateId}
				onSubmit={upgradeCertificate}
				onReset={resetCertificate}
			>
				<div className="row">
					<div className="col">
						<label htmlFor="name" className="form-label">
							Name
						</label>
						<input
							id="name"
							name="name"
							defaultValue={object?.data?.name}
							type="text"
							className="form-control mb-3"
							placeholder=""
						/>
					</div>
					<div className="col">
						<label htmlFor="organization" className="form-label">
							Organization
						</label>
						<input
							id="organization"
							name="organization"
							defaultValue={object?.data?.organization}
							type="text"
							className="form-control mb-3"
							placeholder=""
						/>
					</div>
				</div>
				<div className="row">
					<div className="col">
						<label htmlFor="from" className="form-label">
							From
						</label>
						<input
							id="from"
							name="from"
							defaultValue={toDateInput(object?.data?.from)}
							type="date"
							className="form-control mb-3"
							placeholder=""
						/>
					</div>
					<div className="col">
						<label htmlFor="to" className="form-label">
							To
						</label>
						<input
							id="to"
							name="to"
							defaultValue={toDateInput(object?.data?.to)}
							type="date"
							className="form-control mb-3"
							placeholder=""
						/>
					</div>
					<div className="col-lg-12">
						<label htmlFor="current" className="form-label">
							Is it current?
						</label>
						<select
							id="current"
							name="current"
							defaultValue={String(Boolean(object?.data?.current))}
							className="form-select mb-3"
						>
							<option value="true">Yes</option>
							<option value="false">No</option>
						</select>
					</div>
				</div>
				<div className="row">
					<div className="col">
						<label htmlFor="credentialId" className="form-label">
							Credential ID
						</label>
						<input
							id="credentialId"
							name="credentialId"
							defaultValue={object?.data?.credentialId}
							type="text"
							className="form-control mb-3"
							placeholder=""
						/>
					</div>
					<div className="col">{fileField("credentialURL")}</div>
					<div className="col-lg-12">
						<label htmlFor="text" className="form-label">
							Text
						</label>
						<MyTextArea
							auth={auth}
							token={token}
							id="text"
							name="text"
							defaultValue={object?.data?.text}
							onModel="Job"
							advancedTextEditor={false}
							customPlaceholder="No description"
							charactersLimit={99999}
							isRequired={false}
						/>
					</div>
				</div>
				{error && (
					<div className="alert alert-danger py-2 px-3 mb-3 small" role="alert">
						{error}
					</div>
				)}
				<FormButtons pending={isSubmitting || isLeaving} />
			</form>
			<FileBrowserModal
				browser={fileBrowser}
				title={
					"File Manager" + (fileTarget ? " — " + FIELD_LABELS[fileTarget] : "")
				}
				currentId={fileTarget ? files[fileTarget].id : ""}
				onApply={applyFile}
			/>
		</>
	);
};

export default UpdateCertificateForm;
