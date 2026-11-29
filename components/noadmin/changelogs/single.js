"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import DropdownButton from "react-bootstrap/DropdownButton";
import he from "he";
import DeleteModal from "@/components/global/deletemodal";
import ParseHtml from "@/layout/parseHtml";
import {
	actionFailed,
	flashElement,
	shakeElement,
	useRowMotion,
} from "@/components/global/actionfeedback";

const PROJECTS = {
	all: "All projects",
	personal: "Personal",
	armedcodellc: "Armed Code, LLC",
	"armedcodellc-entertainment": "Armed Code, LLC - Entertainment",
	"armedcodellc-smartpresentation": "Armed Code, LLC - Smart Presentation",
	"anonymous-secrets-app": "Anonymous Secrets App",
	"play-it-now-app": "Play It Now App",
};

const LABEL_TONES = { bug: "danger", enhancement: "primary" };

const STATUS_TONES = { draft: "secondary", trash: "danger" };

const chipClass = (tone) =>
	`badge rounded-pill fw-medium border bg-${tone}-subtle text-${tone}-emphasis border-${tone}-subtle`;

const TWO_LINES = {
	display: "-webkit-box",
	WebkitLineClamp: 2,
	WebkitBoxOrient: "vertical",
	overflow: "hidden",
};

const excerptOf = (html) =>
	typeof html === "string"
		? he
				.decode(html.replace(/<[^>]*>/g, " "))
				.replace(/\s+/g, " ")
				.trim()
		: "";

const dayOf = (value, timeZone) => {
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return null;
	const format = (options) =>
		date.toLocaleDateString("en-US", { ...options, timeZone });
	return {
		iso: date.toISOString(),
		day: format({ day: "2-digit" }),
		weekday: format({ weekday: "short" }),
		full: format({ dateStyle: "full" }),
	};
};

const Single = ({
	object = {},
	timeZone,
	handleDraft = () => {},
	handlePublish = () => {},
	handleTrash = () => {},
	handleDelete = () => {},
	isDrafting = false,
	isPublishing = false,
	isTrashing = false,
	isDeleting = false,
	leaving = false,
	entering = false,
	onLeft = () => {},
	onEntered = () => {},
	onDeleted = () => {},
}) => {
	const rowRef = useRef(null);
	const [notesOpen, setNotesOpen] = useState(false);
	const id = object._id;
	const title = object.title || "Untitled";
	const day = dayOf(object.createdAt, timeZone);
	const version = String(object.version || "").replace(/^v/i, "");
	const labels = Array.isArray(object.postType) ? object.postType : [];
	const excerpt = excerptOf(object.text);
	const statusTone = STATUS_TONES[object.status];

	const busyLabel =
		(isDrafting && "Drafting") ||
		(isPublishing && "Publishing") ||
		(isTrashing && "Trashing") ||
		(isDeleting && "Deleting") ||
		"";
	const isBusy = busyLabel !== "";

	useRowMotion(rowRef, { id, leaving, entering, onLeft, onEntered });

	const run = async (handler) => {
		const res = await handler(object);
		const node = rowRef.current;
		if (!node) return;
		if (actionFailed(res)) {
			flashElement(node, "error");
			shakeElement(node);
		} else {
			flashElement(node, "success");
		}
	};

	return (
		<li
			ref={rowRef}
			className="list-group-item py-3"
			aria-busy={isBusy || undefined}
			style={
				leaving
					? { overflow: "hidden", pointerEvents: "none" }
					: entering
						? { overflow: "hidden" }
						: undefined
			}
		>
			<div className="d-flex align-items-start gap-3">
				{day && (
					<time
						dateTime={day.iso}
						className={`flex-shrink-0 text-center ${
							object.status === "published"
								? "text-body-emphasis"
								: "text-body-secondary"
						}`}
						style={{ width: "2.5rem" }}
					>
						<span
							className="d-block fs-4 fw-semibold lh-1 font-monospace"
							aria-hidden="true"
						>
							{day.day}
						</span>
						<span
							className="d-block mt-1 small text-uppercase text-body-secondary"
							aria-hidden="true"
						>
							{day.weekday}
						</span>
						<span className="visually-hidden">{day.full}</span>
					</time>
				)}
				<div
					className="flex-grow-1"
					style={{
						minWidth: 0,
						opacity: isBusy ? 0.55 : 1,
						transition: "opacity 150ms ease",
					}}
				>
					<div className="d-flex flex-wrap align-items-center gap-2 mb-1 small">
						{version && (
							<span className="px-1 border rounded font-monospace text-body-emphasis">
								v{version}
							</span>
						)}
						<span className="text-body-secondary">
							{PROJECTS[object.project] || object.project || PROJECTS.all}
						</span>
						{statusTone && (
							<span className={chipClass(statusTone)}>{object.status}</span>
						)}
					</div>
					<h3 className="h6 mb-2 text-break">
						<Link
							href={{
								pathname: `/noadmin/changelogs/update/${id}`,
								query: {},
							}}
							className="link-body-emphasis link-underline-opacity-0 link-underline-opacity-100-hover"
						>
							{title}
						</Link>
					</h3>
					{labels.length > 0 && (
						<ul className="list-inline mb-2" aria-label="Labels">
							{labels.map((label) => (
								<li key={label} className="list-inline-item">
									<span
										className={chipClass(LABEL_TONES[label] || "secondary")}
									>
										{label}
									</span>
								</li>
							))}
						</ul>
					)}
					{excerpt && !notesOpen && (
						<p className="mb-1 small text-body-secondary" style={TWO_LINES}>
							{excerpt}
						</p>
					)}
					{excerpt && (
						<details onToggle={(e) => setNotesOpen(e.currentTarget.open)}>
							<summary
								className="small link-primary"
								style={{ cursor: "pointer" }}
							>
								{notesOpen ? "Hide the notes" : "Read the full notes"}
							</summary>
							{notesOpen && (
								<ParseHtml
									text={object.text}
									classList="mt-2 ps-3 border-start small"
								/>
							)}
						</details>
					)}
				</div>
				<div className="flex-shrink-0">
					<DropdownButton
						title={
							<span className="position-relative d-inline-block">
								<span className={isBusy ? "invisible" : undefined}>
									Options
								</span>
								{isBusy && (
									<span className="position-absolute top-50 start-50 translate-middle d-flex">
										<span
											className="spinner-border spinner-border-sm"
											aria-hidden="true"
										/>
										<span className="visually-hidden">{busyLabel}...</span>
									</span>
								)}
							</span>
						}
						variant="secondary"
						disabled={isBusy || leaving}
					>
						<Link
							href={{
								pathname: `/changelog/${id}/${object.slug || "untitled"}`,
								query: {},
							}}
							className="dropdown-item btn btn-link"
						>
							View&nbsp;It
						</Link>
						{object.status !== "draft" && (
							<button
								type="button"
								className="dropdown-item btn btn-sm"
								disabled={isBusy}
								onClick={() => run(handleDraft)}
							>
								{isDrafting ? <>Drafting&hellip;</> : <>Draft&nbsp;It</>}
							</button>
						)}
						{object.status !== "published" && (
							<button
								type="button"
								className="dropdown-item btn btn-sm"
								disabled={isBusy}
								onClick={() => run(handlePublish)}
							>
								{isPublishing ? <>Publishing&hellip;</> : <>Publish&nbsp;It</>}
							</button>
						)}
						{object.status !== "trash" && (
							<button
								type="button"
								className="dropdown-item btn btn-sm"
								disabled={isBusy}
								onClick={() => run(handleTrash)}
							>
								{isTrashing ? <>Trashing&hellip;</> : <>Trash&nbsp;It</>}
							</button>
						)}
						<hr />
						<DeleteModal
							id={id}
							sId={null}
							location=""
							as="button"
							size="sm"
							classStr={`dropdown-item`}
							action={() => handleDelete(object)}
							itemTitle={title}
							disabled={isBusy}
							onDeleted={() => onDeleted(id)}
							displayText={true}
						/>
					</DropdownButton>
				</div>
			</div>
		</li>
	);
};

export default Single;
