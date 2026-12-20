"use client";
import { useRef, useState, useTransition } from "react";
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

const CreateCertificateForm = ({ token = {}, auth = {}, params = {} }) => {
	const router = useRouter();
	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);

	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLeaving, startLeaving] = useTransition();
	const [error, setError] = useState("");

	const [files, setFiles] = useState({
		credentialURL: EMPTY_FIELD,
	});

	const fileBrowser = useFileBrowser({ kinds: FILE_KINDS });
	const [fileTarget, setFileTarget] = useState("");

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

	const addCertificate = async (e) => {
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
			`/noadmin/companies/${params.id}/certificates`,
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
			setError(actionMessage(res, "Could not create the certificate"));
			shakeElement(form);
			return;
		}

		toast.success(`Certificate created`);
		startLeaving(() => router.push(`/nfabusiness/companies/read/${params.id}`));
	};

	const resetCertificate = () => {
		setError("");
		setFiles({ credentialURL: EMPTY_FIELD });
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
						placeholder="Pick a file or paste a location"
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
					{(value.url || value.id) && (
						<button
							type="button"
							className="btn btn-outline-secondary"
							onClick={() => clearField(field)}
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
					<div className="mb-3" />
				)}
			</>
		);
	};

	return (
		<>
			<form onSubmit={addCertificate} onReset={resetCertificate}>
				<div className="row">
					<div className="col">
						<label htmlFor="name" className="form-label">
							Name
						</label>
						<input
							id="name"
							name="name"
							defaultValue="Unnamed"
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
							defaultValue="No organization"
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
							defaultValue="2025-10-09"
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
							defaultValue="2025-10-10"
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
							defaultValue="false"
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
							defaultValue="No credentialId"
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
							defaultValue="No description..."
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

export default CreateCertificateForm;
