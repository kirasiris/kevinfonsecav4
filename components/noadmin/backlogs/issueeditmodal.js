"use client";
import { useId, useRef, useState } from "react";
import Modal from "react-bootstrap/Modal";
import FormButtons from "@/components/global/formbuttons";
import MyTextArea from "@/components/global/myfinaltextarea";
import {
	actionMessage,
	shakeElement,
} from "@/components/global/actionfeedback";
import { useIsMounted } from "@/components/global/filemanagerui";
import { isFailure } from "@/helpers/filemanagerhelpers";
import {
	ISSUE_COLUMNS,
	ISSUE_LABELS,
	ISSUE_PRIORITIES,
	ISSUE_SIZES,
	ISSUE_STATUSES,
	ISSUE_TYPES,
	metaOf,
} from "@/helpers/issueboard";
import { AssigneePicker } from "./issueassignees";

const DOT_STYLE = {
	width: "0.5rem",
	height: "0.5rem",
	boxShadow: "inset 0 0 0 1px rgba(31, 35, 40, 0.2)",
};

const labelIdsOf = (issue) =>
	(Array.isArray(issue?.labels) ? issue.labels : [issue?.labels]).filter(
		Boolean,
	);

const mentionsFrom = (value) => {
	if (value === null) return undefined;
	try {
		const list = JSON.parse(value || "[]");
		return Array.isArray(list) ? list : undefined;
	} catch {
		return undefined;
	}
};

const IssueEditModal = ({
	issue = null,
	show = false,
	directory,
	onHide = () => {},
	onExited = () => {},
	onSave = async () => {},
	onAssign = async () => {},
}) => {
	const titleId = useId();
	const fieldId = useId();
	const isMountedRef = useIsMounted();
	const titleRef = useRef(null);
	const savingRef = useRef(false);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");

	const description = typeof issue?.text === "string" ? issue.text : null;
	const column = metaOf(ISSUE_COLUMNS, issue?.backlogStatus);
	const labels = labelIdsOf(issue);

	const hide = () => {
		if (!savingRef.current) onHide();
	};

	const handleExited = () => {
		setError("");
		onExited();
	};

	const fail = (form, message) => {
		setError(message);
		shakeElement(form);
	};

	const save = async (e) => {
		e.preventDefault();
		if (savingRef.current || !issue) return;
		const form = e.currentTarget;
		if (description === null) {
			fail(
				form,
				"This issue's description didn't load. Reload the board, then try again.",
			);
			return;
		}
		const formData = new FormData(form);
		const title = String(formData.get("title") || "").trim();
		if (!title) {
			fail(form, "Please add a title.");
			titleRef.current?.focus();
			return;
		}
		const fields = {
			title,
			text: String(formData.get("text") ?? ""),
			status: String(formData.get("status") || issue.status || "published"),
			commented: formData.get("commented") === "true",
			issueType: String(formData.get("issueType") || "task"),
			priority: String(formData.get("priority") || "low"),
			size: String(formData.get("size") || "medium"),
			labels: formData.getAll("labels").map(String),
		};

		savingRef.current = true;
		setSaving(true);
		setError("");
		const res = await onSave(
			issue,
			fields,
			mentionsFrom(formData.get("text_users")),
		);
		savingRef.current = false;
		if (!isMountedRef.current) return;
		setSaving(false);

		if (isFailure(res)) {
			fail(form, actionMessage(res, "Could not update the issue."));
			return;
		}
		onHide();
	};

	return (
		<Modal
			show={show && Boolean(issue)}
			onHide={hide}
			onEntered={() => titleRef.current?.focus()}
			onExited={handleExited}
			backdrop={saving ? "static" : true}
			keyboard={!saving}
			size="lg"
			restoreFocus={false}
			aria-labelledby={titleId}
		>
			{issue && (
				<form key={issue.__key} onSubmit={save} onReset={() => setError("")}>
					<Modal.Header closeButton>
						<div className="d-flex flex-column gap-1">
							<div className="modal-title h5 mb-0" id={titleId}>
								Edit issue
							</div>
							<span className="small text-body-secondary d-inline-flex align-items-center gap-2">
								<span
									aria-hidden
									className="d-inline-block rounded-circle"
									style={{ ...DOT_STYLE, backgroundColor: column.color }}
								/>
								{column.label}
							</span>
						</div>
					</Modal.Header>
					<div className="modal-body">
						<div className="row g-4">
							<div className="col-lg-8">
								<label htmlFor={`${fieldId}-title`} className="form-label">
									Title
								</label>
								<input
									ref={titleRef}
									id={`${fieldId}-title`}
									name="title"
									type="text"
									defaultValue={issue.title || ""}
									className="form-control mb-3"
									required
									placeholder="Untitled"
								/>
								<label htmlFor={`${fieldId}-text`} className="form-label">
									Description
								</label>
								{description === null ? (
									<div
										className="alert alert-warning py-2 px-3 small mb-0"
										role="alert"
									>
										This issue&apos;s description didn&apos;t load, so it
										can&apos;t be saved from here. Reload the board, then try
										again.
									</div>
								) : (
									<MyTextArea
										auth={undefined}
										token={undefined}
										id={`${fieldId}-text`}
										name="text"
										defaultValue={description}
										onModel="Issue"
										advancedTextEditor={false}
										customPlaceholder="No description"
										charactersLimit={99999}
										isRequired={true}
									/>
								)}
							</div>
							<div className="col-lg-4 d-flex flex-column gap-3">
								<AssigneePicker
									issue={issue}
									directory={directory}
									onAssign={onAssign}
								/>
								<div className="row g-2">
									<div className="col-6">
										<label
											htmlFor={`${fieldId}-type`}
											className="form-label small mb-1"
										>
											Type
										</label>
										<select
											id={`${fieldId}-type`}
											name="issueType"
											defaultValue={issue.issueType || "task"}
											className="form-select form-select-sm"
										>
											{ISSUE_TYPES.map((option) => (
												<option key={option.id} value={option.id}>
													{option.label}
												</option>
											))}
										</select>
									</div>
									<div className="col-6">
										<label
											htmlFor={`${fieldId}-priority`}
											className="form-label small mb-1"
										>
											Priority
										</label>
										<select
											id={`${fieldId}-priority`}
											name="priority"
											defaultValue={issue.priority || "low"}
											className="form-select form-select-sm"
										>
											{ISSUE_PRIORITIES.map((option) => (
												<option key={option.id} value={option.id}>
													{option.label}
												</option>
											))}
										</select>
									</div>
									<div className="col-6">
										<label
											htmlFor={`${fieldId}-size`}
											className="form-label small mb-1"
										>
											Size
										</label>
										<select
											id={`${fieldId}-size`}
											name="size"
											defaultValue={issue.size || "medium"}
											className="form-select form-select-sm"
										>
											{ISSUE_SIZES.map((option) => (
												<option key={option.id} value={option.id}>
													{option.label}
												</option>
											))}
										</select>
									</div>
									<div className="col-6">
										<label
											htmlFor={`${fieldId}-status`}
											className="form-label small mb-1"
										>
											Status
										</label>
										<select
											id={`${fieldId}-status`}
											name="status"
											defaultValue={issue.status || "published"}
											className="form-select form-select-sm"
										>
											{ISSUE_STATUSES.map((option) => (
												<option key={option.id} value={option.id}>
													{option.label}
												</option>
											))}
										</select>
									</div>
									<div className="col-12">
										<label
											htmlFor={`${fieldId}-commented`}
											className="form-label small mb-1"
										>
											Allow comments
										</label>
										<select
											id={`${fieldId}-commented`}
											name="commented"
											defaultValue={String(issue.commented === true)}
											className="form-select form-select-sm"
										>
											<option value="true">Yes</option>
											<option value="false">No</option>
										</select>
									</div>
								</div>
								<fieldset>
									<legend className="form-label fs-6 mb-2">Labels</legend>
									<div className="d-flex flex-wrap gap-1">
										{ISSUE_LABELS.map((label) => {
											const id = `${fieldId}-label-${label.id}`;
											return (
												<span key={label.id}>
													<input
														id={id}
														type="checkbox"
														name="labels"
														value={label.id}
														defaultChecked={labels.includes(label.id)}
														className="btn-check"
														autoComplete="off"
													/>
													<label
														htmlFor={id}
														className="btn btn-sm btn-outline-secondary rounded-pill d-inline-flex align-items-center gap-1"
													>
														<span
															aria-hidden
															className="d-inline-block rounded-circle"
															style={{
																...DOT_STYLE,
																backgroundColor: label.color,
															}}
														/>
														{label.label}
													</label>
												</span>
											);
										})}
									</div>
								</fieldset>
							</div>
						</div>
						{error && (
							<div
								className="alert alert-danger py-2 px-3 mt-3 mb-0 small"
								role="alert"
							>
								{error}
							</div>
						)}
					</div>
					<div className="modal-footer justify-content-between">
						<FormButtons classList="" pending={saving} />
					</div>
				</form>
			)}
		</Modal>
	);
};

export default IssueEditModal;
