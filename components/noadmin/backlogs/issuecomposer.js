"use client";
import { useEffect, useId, useRef, useState } from "react";
import {
	actionFailed,
	actionMessage,
	shakeElement,
} from "@/components/global/actionfeedback";
import { useIsMounted } from "@/components/global/filemanagerui";
import {
	ISSUE_LABELS,
	ISSUE_PRIORITIES,
	ISSUE_SIZES,
	ISSUE_TYPES,
} from "@/helpers/issueboard";

const TYPE_LABEL = { task: "enhancement", bug: "bug", feature: "enhancement" };

const IssueComposer = ({
	columnLabel = "",
	blockedReason = "",
	onCreate = async () => {},
	onClose = () => {},
}) => {
	const fieldId = useId();
	const isMountedRef = useIsMounted();
	const formRef = useRef(null);
	const titleRef = useRef(null);
	const [title, setTitle] = useState("");
	const [issueType, setIssueType] = useState("task");
	const [priority, setPriority] = useState("low");
	const [size, setSize] = useState("medium");
	const [label, setLabel] = useState(TYPE_LABEL.task);
	const [labelPicked, setLabelPicked] = useState(false);
	const [pending, setPending] = useState(false);
	const [error, setError] = useState("");

	useEffect(() => {
		if (!pending) titleRef.current?.focus();
	}, [pending]);

	const reject = (message) => {
		setError(message);
		shakeElement(formRef.current);
		titleRef.current?.focus();
	};

	const handleTypeChange = (e) => {
		setIssueType(e.target.value);
		if (!labelPicked) setLabel(TYPE_LABEL[e.target.value] || "enhancement");
	};

	const handleSubmit = async (e) => {
		e.preventDefault();
		if (pending) return;
		const trimmed = title.trim();
		if (!trimmed) {
			reject("Give the issue a title.");
			return;
		}
		if (blockedReason) {
			reject(blockedReason);
			return;
		}
		setPending(true);
		setError("");
		let res;
		try {
			res = await onCreate({
				title: trimmed,
				issueType,
				priority,
				size,
				labels: [label],
			});
		} catch (err) {
			res = { status: "error", message: err?.message };
		}
		if (!isMountedRef.current) return;
		setPending(false);
		if (actionFailed(res)) {
			setError(
				actionMessage(res, "Could not add the issue. Please try again."),
			);
			shakeElement(formRef.current);
			return;
		}

		setTitle("");
	};

	const handleKeyDown = (e) => {
		if (e.key !== "Escape" || pending) return;
		e.stopPropagation();
		onClose();
	};

	const select = (key, text, value, onChange, options) => (
		<div className="col-6">
			<label
				htmlFor={`${fieldId}-${key}`}
				className="form-label small text-body-secondary mb-1"
			>
				{text}
			</label>
			<select
				id={`${fieldId}-${key}`}
				className="form-select form-select-sm"
				value={value}
				onChange={onChange}
			>
				{options.map((option) => (
					<option key={option.id} value={option.id}>
						{option.label}
					</option>
				))}
			</select>
		</div>
	);

	return (
		<form
			ref={formRef}
			className="card border-primary-subtle"
			onSubmit={handleSubmit}
			onKeyDown={handleKeyDown}
			aria-label={`Add an issue to ${columnLabel}`}
			noValidate
		>
			<fieldset
				className="card-body d-flex flex-column gap-2 p-2"
				disabled={pending}
			>
				<label htmlFor={`${fieldId}-title`} className="visually-hidden">
					Title
				</label>
				<input
					ref={titleRef}
					id={`${fieldId}-title`}
					type="text"
					className={`form-control form-control-sm ${error ? "is-invalid" : ""}`}
					placeholder="Start typing a title"
					autoComplete="off"
					maxLength={200}
					value={title}
					onChange={(e) => {
						setTitle(e.target.value);
						if (error) setError("");
					}}
					aria-invalid={error ? true : undefined}
					aria-describedby={error ? `${fieldId}-error` : undefined}
				/>
				<div className="row g-2">
					{select("type", "Type", issueType, handleTypeChange, ISSUE_TYPES)}
					{select(
						"priority",
						"Priority",
						priority,
						(e) => setPriority(e.target.value),
						ISSUE_PRIORITIES,
					)}
					{select(
						"size",
						"Size",
						size,
						(e) => setSize(e.target.value),
						ISSUE_SIZES,
					)}
					{select(
						"label",
						"Label",
						label,
						(e) => {
							setLabel(e.target.value);
							setLabelPicked(true);
						},
						ISSUE_LABELS,
					)}
				</div>
				{error && (
					<div
						id={`${fieldId}-error`}
						className="small text-danger"
						role="alert"
					>
						{error}
					</div>
				)}
				{blockedReason && !error && (
					<p className="small text-body-secondary mb-0">{blockedReason}</p>
				)}
				<div className="d-flex justify-content-end gap-2">
					<button
						type="button"
						className="btn btn-outline-secondary btn-sm"
						onClick={onClose}
					>
						Cancel
					</button>
					<button
						type="submit"
						className="btn btn-success btn-sm"
						disabled={Boolean(blockedReason)}
					>
						{pending ? (
							<>
								<span
									className="spinner-border spinner-border-sm me-1"
									aria-hidden="true"
								/>
								Adding...
							</>
						) : (
							"Add"
						)}
					</button>
				</div>
			</fieldset>
		</form>
	);
};

export default IssueComposer;
