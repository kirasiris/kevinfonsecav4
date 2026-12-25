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
	safeFetch,
} from "@/helpers/filemanagerhelpers";
import { revalidateLayout } from "@/helpers/revalidatelayout";
import {
	FileBrowserModal,
	useFileBrowser,
} from "@/components/global/filemanagerui";
import {
	actionMessage,
	shakeElement,
	useIsMounted,
} from "@/components/global/actionfeedback";

const FIELD_LABELS = {
	showcase_image: "Showcase Image",
	favicon: "Favicon",
	logo: "Logo",
};

const FIELDS = ["showcase_image", "favicon", "logo"];

const EMPTY_FIELD = { url: "", id: "", name: "" };

const normalizeFileValue = (raw) => {
	if (!raw || typeof raw !== "object") return EMPTY_FIELD;
	return {
		url: fileUrlOf(raw),
		id: raw._id ? String(raw._id) : "",
		name: fileNameOf(raw),
	};
};

const hydrateFields = (data) => ({
	showcase_image: normalizeFileValue(data && data.showcase_image),
	favicon: normalizeFileValue(data && data.favicon),
	logo: normalizeFileValue(data && data.logo),
});

const UpdateSettingForm = ({ token = {}, auth = {}, object = {} }) => {
	const router = useRouter();
	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);

	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLeaving, startLeaving] = useTransition();
	const [error, setError] = useState("");

	const settingsId = object?.data?._id;

	const [files, setFiles] = useState(() => hydrateFields(object?.data));

	const fileBrowser = useFileBrowser({ formatType: "image" });
	const [fileTarget, setFileTarget] = useState("");

	useEffect(() => {
		if (!object?.data) return;
		setFiles(hydrateFields(object.data));
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [settingsId]);

	const openFileManager = (target) => {
		setFileTarget(target);
		fileBrowser.openFileManager();
	};

	const applyFile = (item) => {
		if (!item || !fileTarget) return;
		setFiles((prev) => ({
			...prev,
			[fileTarget]: {
				url: fileUrlOf(item),
				id: idOf(item),
				name: fileNameOf(item),
			},
		}));
		fileBrowser.closeFileManager();
		setFileTarget("");
	};

	const setFieldUrl = (field, url) => {
		setFiles((prev) => ({ ...prev, [field]: { url, id: "", name: "" } }));
	};

	const clearField = (field) => {
		setFiles((prev) => ({ ...prev, [field]: EMPTY_FIELD }));
	};

	const resetField = (field) => {
		const original = normalizeFileValue(object?.data?.[field]);
		setFiles((prev) => ({ ...prev, [field]: original }));
	};

	const isDirty = (field) =>
		files[field].id !== normalizeFileValue(object?.data?.[field]).id;

	const upgradeSetting = async (e) => {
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

		const fileId = (field) =>
			formData.get(field + "Id") ||
			(normalizeFileValue(object?.data?.[field]).id ? null : undefined);

		const rawFormData = {
			author: formData.get("author"),
			author_email: formData.get("author_email"),
			site_url: formData.get("site_url"),
			home_url: formData.get("home_url"),
			favicon: fileId("favicon"),
			logo: fileId("logo"),
			charset: formData.get("charset"),
			title: formData.get("title"),
			text: formData.get("text"),
			showcase_image: fileId("showcase_image"),
			maintenance: formData.get("maintenance"),
			inspectElement: formData.get("inspectElement"),
			address: formData.get("address"),
			language: formData.get("language"),
			google_api: formData.get("google_api"),
			calendar: {
				availableDays: formData.getAll("available_days"),
				timeRange: {
					start: formData.get("start_range"),
					end: formData.get("end_range"),
				},
			},
			social: {
				facebook: formData.get("facebook"),
				twitter: formData.get("twitter"),
				youtube: formData.get("youtube"),
				instagram: formData.get("instagram"),
			},
			ads: {
				first: formData.get("first_ad"),
				second: formData.get("second_ad"),
				third: formData.get("third_ad"),
				fourth: formData.get("fourth_ad"),
			},
			scripts: {
				head: formData.get("script_head"),
				footer: formData.get("script_footer"),
			},
		};

		submittingRef.current = true;
		setIsSubmitting(true);
		setError("");

		const res = await safeFetch(
			`/noadmin/settings/${object?.data?._id}`,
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
			setError(actionMessage(res, "Could not update the setting"));
			shakeElement(form);
			return;
		}
		// The root layout reads this record with `force-cache`, so the title,
		// logo, scripts, maintenance mode and inspect element would all keep
		// their old values for visitors until the cache entry expired
		await revalidateLayout();
		if (!isMountedRef.current) return;
		toast.success(`Setting updated`);
		startLeaving(() => router.push(`/noadmin/settings`));
	};

	const resetSetting = () => {
		setError("");
		setFiles(hydrateFields(object?.data));
	};

	const fileField = (field) => {
		const value = files[field];
		const kind = guessKind(value.url);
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
								className="fa-solid fa-xmark align-middle"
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
								crossOrigin="anonymous"
							/>
						) : (
							<i className="fa-solid fa-file" aria-hidden="true" />
						)}
						{/* <span className="text-truncate">
							{value.name || value.url}
							{value.id ? " · " + value.id : " · manual location"}
						</span> */}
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
				key={object?.data?._id}
				className="row"
				onSubmit={upgradeSetting}
				onReset={resetSetting}
			>
				<div className="col">
					<label htmlFor="title" className="form-label">
						Title
					</label>
					<input
						id="title"
						name="title"
						defaultValue={object?.data?.title}
						type="text"
						className="form-control mb-3"
						placeholder=""
					/>
					{fileField("showcase_image")}
					<label htmlFor="text" className="form-label">
						Text
					</label>
					<MyTextArea
						auth={auth}
						token={token}
						id="text"
						name="text"
						defaultValue={object?.data?.text}
						onModel="Setting"
						advancedTextEditor={false}
						customPlaceholder="No description"
						charactersLimit={99999}
						isRequired={true}
					/>
					<div className="row">
						<div className="col">
							<label htmlFor="author" className="form-label">
								Author
							</label>
							<input
								id="author"
								name="author"
								defaultValue={object?.data?.author}
								type="text"
								className="form-control mb-3"
								placeholder=""
							/>
						</div>
						<div className="col">
							<label htmlFor="author_email" className="form-label">
								Author Email
							</label>
							<input
								id="author_email"
								name="author_email"
								defaultValue={object?.data?.author_email}
								type="text"
								className="form-control mb-3"
								placeholder=""
							/>
						</div>
					</div>
					<div className="row">
						<div className="col">
							<label htmlFor="site_url" className="form-label">
								Site Url
							</label>
							<input
								id="site_url"
								name="site_url"
								defaultValue={object?.data?.site_url}
								type="text"
								className="form-control mb-3"
								placeholder=""
							/>
						</div>
						<div className="col">
							<label htmlFor="home_url" className="form-label">
								Home Url
							</label>
							<input
								id="home_url"
								name="home_url"
								defaultValue={object?.data?.home_url}
								type="text"
								className="form-control mb-3"
								placeholder=""
							/>
						</div>
					</div>
					<div className="row">
						<div className="col">{fileField("favicon")}</div>
						<div className="col">{fileField("logo")}</div>
						<div className="col">
							<label htmlFor="charset" className="form-label">
								Charset
							</label>
							<input
								id="charset"
								name="charset"
								defaultValue={object?.data?.charset}
								type="text"
								className="form-control mb-3"
								placeholder=""
							/>
						</div>
						<div className="col">
							<label htmlFor="maintenance" className="form-label">
								Maintenance Mode
							</label>
							<select
								id="maintenance"
								name="maintenance"
								defaultValue={object?.data?.maintenance.toString()}
								className="form-select"
							>
								<option value={true}>Yes</option>
								<option value={false}>No</option>
							</select>
						</div>
						<div className="col">
							<label htmlFor="inspectElement" className="form-label">
								Enable Inspect Element
							</label>
							<select
								id="inspectElement"
								name="inspectElement"
								defaultValue={object?.data?.inspectElement.toString()}
								className="form-select"
							>
								<option value={true}>Yes</option>
								<option value={false}>No</option>
							</select>
						</div>
					</div>
					<label htmlFor="address" className="form-label">
						Address
					</label>
					<input
						id="address"
						name="address"
						defaultValue={object?.data?.address}
						type="text"
						className="form-control mb-3"
						placeholder=""
					/>
					<label htmlFor="language" className="form-label">
						Language
					</label>
					<input
						id="language"
						name="language"
						defaultValue={object?.data?.language}
						type="text"
						className="form-control mb-3"
						placeholder=""
					/>
					<div className="row">
						<div className="col">
							<label htmlFor="facebook" className="form-label">
								Facebook
							</label>
							<input
								id="facebook"
								name="facebook"
								defaultValue={object?.data?.social?.facebook}
								type="text"
								className="form-control mb-3"
								placeholder=""
							/>
						</div>
						<div className="col">
							<label htmlFor="twitter" className="form-label">
								Twitter
							</label>
							<input
								id="twitter"
								name="twitter"
								defaultValue={object?.data?.social?.twitter}
								type="text"
								className="form-control mb-3"
								placeholder=""
							/>
						</div>
						<div className="col">
							<label htmlFor="youtube" className="form-label">
								YouTube
							</label>
							<input
								id="youtube"
								name="youtube"
								defaultValue={object?.data?.social?.youtube}
								type="text"
								className="form-control mb-3"
								placeholder=""
							/>
						</div>
						<div className="col">
							<label htmlFor="instagram" className="form-label">
								Instagram
							</label>
							<input
								id="instagram"
								name="instagram"
								defaultValue={object?.data?.social?.instagram}
								type="text"
								className="form-control mb-3"
								placeholder=""
							/>
						</div>
					</div>
					<label htmlFor="google_api" className="form-label">
						Google API
					</label>
					<input
						id="google_api"
						name="google_api"
						defaultValue={object?.data?.google_api}
						type="text"
						className="form-control mb-3"
						placeholder=""
					/>
					<div className="row">
						<h1>Calendar</h1>
						<div className="col">
							<label htmlFor="available_days" className="form-label">
								Available Days
							</label>
							<select
								id="available_days"
								name="available_days"
								defaultValue={(object?.data?.calendar?.availableDays ?? []).map(
									String,
								)}
								className="form-select"
								multiple
							>
								<option value={`0`}>Sunday</option>
								<option value={`1`}>Monday</option>
								<option value={`2`}>Tuesday</option>
								<option value={`3`}>Wednesday</option>
								<option value={`4`}>Thursday</option>
								<option value={`5`}>Friday</option>
								<option value={`6`}>Saturday</option>
							</select>
						</div>
						<div className="col">
							<label htmlFor="start_range" className="form-label">
								Start Range
							</label>
							<input
								id="start_range"
								name="start_range"
								defaultValue={object?.data?.calendar?.timeRange?.start}
								type="text"
								className="form-control mb-3"
								placeholder="00:00"
							/>
							<label htmlFor="end_range" className="form-label">
								End Range
							</label>
							<input
								id="end_range"
								name="end_range"
								defaultValue={object?.data?.calendar?.timeRange?.end}
								type="text"
								className="form-control mb-3"
								placeholder="23:59"
							/>
						</div>
					</div>
					<div className="row">
						<h1>Ads</h1>
						<div className="col">
							<label htmlFor="first_ad" className="form-label">
								First
							</label>
							<MyTextArea
								auth={undefined}
								token={undefined}
								id="first_ad"
								name="first_ad"
								defaultValue={object?.data?.ads?.first}
								onModel="Setting"
								advancedTextEditor={false}
								customPlaceholder=""
								charactersLimit={9999}
								isRequired={false}
							/>
						</div>
						<div className="col">
							<label htmlFor="second_ad" className="form-label">
								Second
							</label>
							<MyTextArea
								auth={undefined}
								token={undefined}
								id="second_ad"
								name="second_ad"
								defaultValue={object?.data?.ads?.second}
								onModel="Setting"
								advancedTextEditor={false}
								customPlaceholder=""
								charactersLimit={9999}
								isRequired={false}
							/>
						</div>
						<div className="col">
							<label htmlFor="third_ad" className="form-label">
								Third
							</label>
							<MyTextArea
								auth={undefined}
								token={undefined}
								id="third_ad"
								name="third_ad"
								defaultValue={object?.data?.ads?.third}
								onModel="Setting"
								advancedTextEditor={false}
								customPlaceholder=""
								charactersLimit={9999}
								isRequired={false}
							/>
						</div>
						<div className="col">
							<label htmlFor="fourth_ad" className="form-label">
								Fourth
							</label>
							<MyTextArea
								auth={undefined}
								token={undefined}
								id="fourth_ad"
								name="fourth_ad"
								defaultValue={object?.data?.ads?.fourth}
								onModel="Setting"
								advancedTextEditor={false}
								customPlaceholder=""
								charactersLimit={9999}
								isRequired={false}
							/>
						</div>
					</div>
					<div className="row">
						<h1>Scripts</h1>
						<div className="col">
							<label htmlFor="script_head" className="form-label">
								Head
							</label>
							<MyTextArea
								auth={undefined}
								token={undefined}
								id="script_head"
								name="script_head"
								defaultValue={object?.data?.scripts?.head}
								onModel="Setting"
								advancedTextEditor={false}
								customPlaceholder="Paste some JS code here"
								charactersLimit={9999}
								isRequired={false}
							/>
						</div>
						<div className="col">
							<label htmlFor="script_footer" className="form-label">
								Footer
							</label>
							<MyTextArea
								auth={undefined}
								token={undefined}
								id="script_footer"
								name="script_footer"
								defaultValue={object?.data?.scripts?.footer}
								onModel="Setting"
								advancedTextEditor={false}
								customPlaceholder="Paste some JS code here"
								charactersLimit={9999}
								isRequired={false}
							/>
						</div>
					</div>
					<br />
					{error && (
						<div
							className="alert alert-danger py-2 px-3 mb-3 small"
							role="alert"
						>
							{error}
						</div>
					)}
					<FormButtons pending={isSubmitting || isLeaving} />
				</div>
			</form>
			<FileBrowserModal
				browser={fileBrowser}
				title={
					"File Manager" + (fileTarget ? " — " + FIELD_LABELS[fileTarget] : "")
				}
				noun="image"
				currentId={fileTarget ? files[fileTarget].id : ""}
				onApply={applyFile}
			/>
		</>
	);
};

export default UpdateSettingForm;
