"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import DropdownButton from "react-bootstrap/DropdownButton";
import he from "he";
import LocalDate from "@/components/global/localdate";
import DeleteModal from "@/components/global/deletemodal";
import ParseHtml from "@/layout/parseHtml";
import {
	useRowMotion,
	runWithFeedback,
} from "@/components/global/actionfeedback";

const SEX_LABELS = { male: "Male", female: "Female" };

const STATUS_TONES = { draft: "secondary", trash: "danger" };

const LONG_SECRET = 220;

const chipClass = (tone) =>
	`badge rounded-pill fw-medium border bg-${tone}-subtle text-${tone}-emphasis border-${tone}-subtle`;

const THREE_LINES = {
	display: "-webkit-box",
	WebkitLineClamp: 3,
	WebkitBoxOrient: "vertical",
	overflow: "hidden",
};

const isHtml = (text) => /<[a-z][\s\S]*>/i.test(text);

const excerptOf = (text) =>
	typeof text === "string"
		? he
				.decode(text.replace(/<[^>]*>/g, " "))
				.replace(/\s+/g, " ")
				.trim()
		: "";

// Titles are free-form nicknames, often starting with an emoji.
const glyphOf = (title) => Array.from(String(title || "").trim())[0] || "?";

const FullSecret = ({ text }) =>
	isHtml(text) ? (
		<ParseHtml text={text} classList="mt-2 ps-3 border-start text-break" />
	) : (
		<p
			className="mt-2 mb-0 ps-3 border-start text-break"
			style={{ whiteSpace: "pre-line" }}
		>
			{text.trim()}
		</p>
	);

const Single = ({
	object = {},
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
	const [expanded, setExpanded] = useState(false);
	const [revealed, setRevealed] = useState(false);
	const id = object._id;
	const title = object.title || "Anonymous";
	const isEncrypted =
		object.text !== undefined && typeof object.text !== "string";
	const excerpt = excerptOf(object.text);
	const isLong =
		excerpt.length > LONG_SECRET ||
		(typeof object.text === "string" &&
			(object.text.match(/\n|<\/p>|<br/gi) || []).length > 2);
	const hidden = object.nsfw && !revealed;
	const statusTone = STATUS_TONES[object.status];
	const tags = Array.isArray(object.tags) ? object.tags : [];
	const who = [
		SEX_LABELS[object.sex] || object.sex,
		object.age ? `${object.age}` : "",
	]
		.filter(Boolean)
		.join(", ");

	const busyLabel =
		(isDrafting && "Drafting") ||
		(isPublishing && "Publishing") ||
		(isTrashing && "Trashing") ||
		(isDeleting && "Deleting") ||
		"";
	const isBusy = busyLabel !== "";

	useRowMotion(rowRef, { id, leaving, entering, onLeft, onEntered });

	const run = (handler) => runWithFeedback(rowRef, handler, object);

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
				<span
					className="flex-shrink-0 d-flex align-items-center justify-content-center rounded-circle border bg-body-tertiary fw-semibold text-body-emphasis"
					style={{ width: 44, height: 44, fontSize: "1.125rem" }}
					aria-hidden="true"
				>
					{glyphOf(object.title)}
				</span>
				<div
					className="flex-grow-1"
					style={{
						minWidth: 0,
						opacity: isBusy ? 0.55 : 1,
						transition: "opacity 150ms ease",
					}}
				>
					<div className="d-flex flex-wrap align-items-baseline column-gap-2 row-gap-1">
						<h3 className="h6 mb-0 text-break">
							<Link
								href={{
									pathname: `/noadmin/secrets/read/${id}`,
									query: {},
								}}
								className="link-body-emphasis link-underline-opacity-0 link-underline-opacity-100-hover"
							>
								{title}
							</Link>
						</h3>
						<span className="small text-body-secondary">
							{who}
							{who && object.state && <>&nbsp;&middot;&nbsp;</>}
							{object.state && (
								<abbr title="State" className="text-decoration-none">
									{object.state}
								</abbr>
							)}
							&nbsp;&middot;&nbsp;
							<LocalDate value={object.createdAt} />
						</span>
						{statusTone && (
							<span className={chipClass(statusTone)}>{object.status}</span>
						)}
					</div>

					<div className="position-relative mt-2">
						<div
							aria-hidden={hidden || undefined}
							style={
								hidden ? { filter: "blur(6px)", userSelect: "none" } : undefined
							}
						>
							{isEncrypted ? (
								<p className="mb-0 fst-italic text-body-secondary">
									This secret is encrypted or password protected.
								</p>
							) : expanded && !hidden ? (
								<FullSecret text={object.text} />
							) : (
								<p className="mb-0 text-break" style={THREE_LINES}>
									{excerpt || (
										<span className="fst-italic text-body-secondary">
											No text
										</span>
									)}
								</p>
							)}
						</div>
						{hidden && (
							<div className="position-absolute top-50 start-0 translate-middle-y">
								<button
									type="button"
									className="btn btn-sm btn-light border"
									onClick={() => setRevealed(true)}
								>
									Show NSFW secret
								</button>
							</div>
						)}
					</div>

					<div className="d-flex flex-wrap align-items-center gap-2 mt-2 small">
						{!hidden && isLong && !isEncrypted && (
							<button
								type="button"
								className="btn btn-link btn-sm p-0 align-baseline"
								aria-expanded={expanded}
								onClick={() => setExpanded((open) => !open)}
							>
								{expanded ? "Show less" : "Read the full secret"}
							</button>
						)}
						{object.nsfw && <span className={chipClass("danger")}>NSFW</span>}
						{object.isPasswordProtected && (
							<span className={chipClass("warning")}>Password protected</span>
						)}
						{object.commented === false && (
							<span className={chipClass("secondary")}>Comments off</span>
						)}
						{tags.map((tag) => (
							<span key={tag} className={chipClass("secondary")}>
								#{tag}
							</span>
						))}
					</div>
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
								pathname: `/noadmin/secrets/read/${id}`,
								query: {
									isAdmin: true,
								},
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
						<Link
							href={{
								pathname: `/noadmin/comments/create`,
								query: {
									resourceId: id,
									onModel: `Secret`,
								},
							}}
							className="dropdown-item btn btn-link"
						>
							Add&nbsp;Comment
						</Link>
						<Link
							href={{
								pathname: `/noadmin/reports/create`,
								query: {
									resourceId: id,
									onModel: `Secret`,
								},
							}}
							className="dropdown-item btn btn-link"
						>
							Add&nbsp;Report
						</Link>
						<hr />
						<DeleteModal
							id={id}
							sId={null}
							location=""
							as="button"
							size="sm"
							classStr={`dropdown-item`}
							action={(id, sId, options) => handleDelete(object, options)}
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
