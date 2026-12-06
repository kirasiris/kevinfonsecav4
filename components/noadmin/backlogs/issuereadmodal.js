"use client";
import { useId } from "react";
import Modal from "react-bootstrap/Modal";
import LocalDate from "@/components/global/localdate";
import ParseHtml from "@/layout/parseHtml";
import {
	ISSUE_COLUMNS,
	ISSUE_LABELS,
	ISSUE_PRIORITIES,
	ISSUE_SIZES,
	ISSUE_STATUSES,
	ISSUE_TYPES,
	metaOf,
} from "@/helpers/issueboard";
import { UserAvatar, userName } from "./issueassignees";

const DOT_STYLE = {
	width: "0.5rem",
	height: "0.5rem",
	boxShadow: "inset 0 0 0 1px rgba(31, 35, 40, 0.2)",
};

const SHRINK_STYLE = { minWidth: 0 };

const labelsOf = (issue) =>
	(Array.isArray(issue?.labels) ? issue.labels : [issue?.labels])
		.filter(Boolean)
		.map((id) => metaOf(ISSUE_LABELS, id));

const assigneesOf = (issue, byId) =>
	(Array.isArray(issue?.assignees) ? issue.assignees : [])
		.map((entry) => {
			const id = typeof entry === "string" ? entry : entry?._id;
			if (!id) return null;
			return byId?.get(id) || (typeof entry === "object" ? entry : { _id: id });
		})
		.filter(Boolean);

const authorOf = (issue, byId) => {
	const user = issue?.user;
	if (!user) return null;
	return typeof user === "string" ? byId?.get(user) || null : user;
};

const isDate = (value) =>
	Boolean(value) && !Number.isNaN(new Date(value).getTime());

const Detail = ({ label, wide = false, className = "", children }) => (
	<div className={wide ? "col-12" : "col-6"}>
		<dt className="fw-normal text-body-secondary mb-1">{label}</dt>
		<dd className={`mb-0 d-flex align-items-center gap-1 ${className}`}>
			{children}
		</dd>
	</div>
);

const IssueReadModal = ({
	issue = null,
	show = false,
	directory,
	onHide = () => {},
	onExited = () => {},
}) => {
	const baseId = useId();
	const titleId = `${baseId}-title`;
	const byId = directory?.byId;

	const column = metaOf(ISSUE_COLUMNS, issue?.backlogStatus);
	const type = metaOf(ISSUE_TYPES, issue?.issueType);
	const priority = metaOf(ISSUE_PRIORITIES, issue?.priority);
	const size = metaOf(ISSUE_SIZES, issue?.size);
	const status = metaOf(ISSUE_STATUSES, issue?.status);
	const labels = labelsOf(issue);
	const assignees = assigneesOf(issue, byId);
	const author = authorOf(issue, byId);
	const description =
		typeof issue?.text === "string" ? issue.text.trim() : null;

	return (
		<Modal
			show={show && Boolean(issue)}
			onHide={onHide}
			onExited={onExited}
			size="lg"
			restoreFocus={false}
			aria-labelledby={titleId}
		>
			{issue && (
				<>
					<Modal.Header closeButton>
						<div className="d-flex flex-column gap-1" style={SHRINK_STYLE}>
							<h2 className="modal-title h5 mb-0 text-break" id={titleId}>
								{issue.title || "Untitled"}
							</h2>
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
							<section
								className="col-lg-8"
								aria-labelledby={`${baseId}-description`}
							>
								<h3
									id={`${baseId}-description`}
									className="form-label fs-6 mb-2"
								>
									Description
								</h3>
								{description === null ? (
									<p className="small text-body-secondary mb-0">
										This issue&apos;s description didn&apos;t load. Reload the
										board to see it.
									</p>
								) : description ? (
									<ParseHtml
										text={description}
										classList="border rounded px-3 pt-3 pb-1 text-break overflow-x-auto"
									/>
								) : (
									<p className="border rounded p-3 text-body-secondary mb-0">
										No description
									</p>
								)}
							</section>
							<div className="col-lg-4 d-flex flex-column gap-3">
								<section aria-labelledby={`${baseId}-assignees`}>
									<h3
										id={`${baseId}-assignees`}
										className="form-label fs-6 mb-2"
									>
										Assignees
									</h3>
									{assignees.length > 0 ? (
										<ul className="list-unstyled d-flex flex-column gap-2 mb-0">
											{assignees.map((user) => (
												<li
													key={user._id}
													className="d-flex align-items-center gap-2 small"
												>
													<UserAvatar user={user} size={24} />
													<span
														className="d-flex flex-column lh-sm"
														style={SHRINK_STYLE}
													>
														<span className="text-truncate">
															{userName(user)}
														</span>
														{user.username && (
															<span className="text-truncate text-body-secondary">
																@{user.username}
															</span>
														)}
													</span>
												</li>
											))}
										</ul>
									) : (
										<p className="small text-body-secondary mb-0">
											No one is assigned yet.
										</p>
									)}
								</section>
								<dl className="row g-2 small mb-0">
									<Detail label="Type">
										<i
											aria-hidden
											className={type.icon || "fa-regular fa-circle-dot"}
										/>
										{type.label}
									</Detail>
									<Detail label="Priority" className={priority.className}>
										{priority.icon && (
											<i aria-hidden className={priority.icon} />
										)}
										{priority.label}
									</Detail>
									<Detail label="Size">{size.label}</Detail>
									<Detail label="Status">{status.label}</Detail>
									<Detail label="Comments" wide>
										{issue.commented === true ? "Allowed" : "Not allowed"}
									</Detail>
									{author && (
										<Detail label="Opened by" wide>
											<UserAvatar user={author} size={20} />
											<span className="text-truncate">{userName(author)}</span>
										</Detail>
									)}
									{isDate(issue.createdAt) && (
										<Detail label="Opened">
											<LocalDate value={issue.createdAt} />
										</Detail>
									)}
									{isDate(issue.updatedAt) && (
										<Detail label="Updated">
											<LocalDate value={issue.updatedAt} />
										</Detail>
									)}
								</dl>
								<section aria-labelledby={`${baseId}-labels`}>
									<h3 id={`${baseId}-labels`} className="form-label fs-6 mb-2">
										Labels
									</h3>
									{labels.length > 0 ? (
										<ul className="list-unstyled d-flex flex-wrap gap-1 mb-0">
											{labels.map((label) => (
												<li
													key={label.id}
													className="badge rounded-pill border text-body-secondary fw-normal d-inline-flex align-items-center gap-1"
												>
													<span
														aria-hidden
														className="d-inline-block rounded-circle"
														style={{
															...DOT_STYLE,
															backgroundColor: label.color || "#cfd3d7",
														}}
													/>
													{label.label}
												</li>
											))}
										</ul>
									) : (
										<p className="small text-body-secondary mb-0">
											No labels yet.
										</p>
									)}
								</section>
							</div>
						</div>
					</div>
				</>
			)}
		</Modal>
	);
};

export default IssueReadModal;
