"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import Dropdown from "react-bootstrap/Dropdown";
import DeleteModal from "@/components/global/deletemodal";
import LocalDate from "@/components/global/localdate";
import { useRowMotion } from "@/components/global/actionfeedback";
import { AssigneeStack } from "./issueassignees";
import {
	ISSUE_LABELS,
	ISSUE_PRIORITIES,
	ISSUE_SIZES,
	ISSUE_TYPES,
	assigneeIdsOf,
	metaOf,
} from "@/helpers/issueboard";

const STATUS_ACTIONS = {
	published: [
		{ action: "draft", label: "Draft It" },
		{ action: "trash", label: "Trash It" },
	],
	draft: [
		{ action: "publish", label: "Publish It" },
		{ action: "trash", label: "Trash It" },
	],
	trash: [
		{ action: "publish", label: "Restore It" },
		{ action: "draft", label: "Draft It" },
	],
};

const MENU_POPPER = { strategy: "fixed" };
const MENU_STYLE = { position: "fixed" };
const CARD_SHADOW = "0 1px 2px rgba(31, 35, 40, 0.08)";
const DROP_BEFORE = `0 -0.5rem 0 -0.3125rem var(--bs-primary), ${CARD_SHADOW}`;
const DROP_AFTER = `0 0.5rem 0 -0.3125rem var(--bs-primary), ${CARD_SHADOW}`;

const labelsOf = (issue) =>
	(Array.isArray(issue.labels) ? issue.labels : [issue.labels])
		.filter(Boolean)
		.map((id) => metaOf(ISSUE_LABELS, id));

const Single = ({
	issue = {},
	view = "published",
	directory = null,
	otherColumns = [],
	canMoveUp = false,
	canMoveDown = false,
	moveDisabled = false,
	actionsDisabled = false,
	busyAction = null,
	draggable = false,
	dragging = false,
	dropBefore = false,
	dropAfter = false,
	focus = false,
	onFocused = () => {},
	onDragStart = () => {},
	onDragEnd = () => {},
	onMove = () => {},
	onMoveBy = () => {},
	onView = () => {},
	onEdit = () => {},
	onStatus = () => {},
	onDelete = async () => {},
	onDeleted = () => {},
	onLeft = () => {},
	onEntered = () => {},
}) => {
	const ref = useRef(null);
	const titleRef = useRef(null);
	const leaving = Boolean(issue.__leaving);
	const entering = Boolean(issue.__entering);
	const isBusy = Boolean(busyAction);
	const menuLocked = isBusy || actionsDisabled || leaving;
	const moveLocked = moveDisabled || leaving;

	const type = metaOf(ISSUE_TYPES, issue.issueType);
	const priority = metaOf(ISSUE_PRIORITIES, issue.priority);
	const size = metaOf(ISSUE_SIZES, issue.size);
	const labels = labelsOf(issue);
	const readHref = {
		pathname: `/noadmin/backlogs/issue/${issue._id}/read`,
		query: { isAdmin: true },
	};

	useRowMotion(ref, {
		id: issue.__key,
		leaving,
		entering,
		onLeft,
		onEntered,
	});

	useEffect(() => {
		if (entering) ref.current?.scrollIntoView({ block: "nearest" });
	}, [entering]);

	useEffect(() => {
		if (!focus) return;
		titleRef.current?.focus();
		onFocused();
	}, [focus, onFocused]);

	const viewFromTitle = (e) => {
		if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
			return;
		}
		e.preventDefault();
		onView(issue.__key);
	};

	return (
		<li
			ref={ref}
			data-issue-key={issue.__key}
			className={`card ${dragging ? "opacity-50" : ""} ${isBusy ? "opacity-75" : ""}`}
			style={{
				boxShadow: dropBefore
					? DROP_BEFORE
					: dropAfter
						? DROP_AFTER
						: CARD_SHADOW,
				cursor: draggable ? "grab" : undefined,
				overflow: leaving || entering ? "hidden" : undefined,
			}}
			draggable={draggable}
			onDragStart={draggable ? (e) => onDragStart(e, issue.__key) : undefined}
			onDragEnd={draggable ? onDragEnd : undefined}
			aria-busy={isBusy || undefined}
		>
			<div className="card-body d-flex flex-column gap-2 p-2">
				<div className="d-flex align-items-center justify-content-between gap-2">
					<span className="small text-body-secondary d-inline-flex align-items-center gap-1">
						<i
							aria-hidden
							className={type.icon || "fa-regular fa-circle-dot"}
						/>
						{type.label}
					</span>
					<Dropdown align="end">
						<Dropdown.Toggle
							variant="link"
							size="sm"
							bsPrefix="issue-card__menu-toggle"
							className="text-body-secondary lh-1 px-1 py-0"
							aria-label={`Options for ${issue.title || "this issue"}`}
						>
							{isBusy ? (
								<span
									className="spinner-border spinner-border-sm"
									aria-hidden="true"
								/>
							) : (
								<i aria-hidden className="fa-solid fa-ellipsis" />
							)}
						</Dropdown.Toggle>
						<Dropdown.Menu popperConfig={MENU_POPPER} style={MENU_STYLE}>
							<Dropdown.Item
								as="button"
								type="button"
								disabled={leaving}
								onClick={() => onView(issue.__key)}
							>
								View&nbsp;It
							</Dropdown.Item>
							<Dropdown.Item
								as="button"
								type="button"
								disabled={menuLocked}
								onClick={() => onEdit(issue.__key)}
							>
								Update
							</Dropdown.Item>
							<hr className="dropdown-divider" />
							<h6 className="dropdown-header">Move</h6>
							<button
								type="button"
								className="dropdown-item"
								disabled={moveLocked || !canMoveUp}
								onClick={() => onMoveBy(issue.__key, -1)}
							>
								Move&nbsp;up
							</button>
							<button
								type="button"
								className="dropdown-item"
								disabled={moveLocked || !canMoveDown}
								onClick={() => onMoveBy(issue.__key, 1)}
							>
								Move&nbsp;down
							</button>
							{otherColumns.map((column) => (
								<button
									key={column.id}
									type="button"
									className="dropdown-item"
									disabled={moveLocked}
									onClick={() => onMove(issue.__key, column.id)}
								>
									To&nbsp;{column.label}
								</button>
							))}
							<hr className="dropdown-divider" />
							{(STATUS_ACTIONS[view] || STATUS_ACTIONS.published).map(
								({ action, label }) => (
									<button
										key={action}
										type="button"
										className="dropdown-item"
										disabled={menuLocked}
										onClick={() => onStatus(issue, action)}
									>
										{busyAction === action ? "..." : label}
									</button>
								),
							)}
							<hr className="dropdown-divider" />
							<DeleteModal
								id={issue._id}
								sId={null}
								location=""
								as="button"
								size="sm"
								classStr="dropdown-item"
								action={(id, sId, options) => onDelete(issue, options)}
								itemTitle={issue.title}
								disabled={menuLocked}
								onDeleted={() => onDeleted(issue.__key)}
								displayText={true}
							/>
						</Dropdown.Menu>
					</Dropdown>
				</div>

				<Link
					ref={titleRef}
					href={readHref}
					onClick={viewFromTitle}
					draggable={false}
					className="fw-semibold lh-sm text-break link-body-emphasis link-underline-opacity-0 link-underline-opacity-100-hover"
				>
					{issue.title || "Untitled"}
				</Link>

				{labels.length > 0 && (
					<ul
						className="list-unstyled d-flex flex-wrap gap-1 mb-0"
						aria-label="Labels"
					>
						{labels.map((label) => (
							<li
								key={label.id}
								className="badge rounded-pill border text-body-secondary fw-normal d-inline-flex align-items-center gap-1"
							>
								<span
									aria-hidden
									className="d-inline-block rounded-circle"
									style={{
										width: "0.5rem",
										height: "0.5rem",
										backgroundColor: label.color || "#cfd3d7",
										boxShadow: "inset 0 0 0 1px rgba(31, 35, 40, 0.2)",
									}}
								/>
								{label.label}
							</li>
						))}
					</ul>
				)}

				<div className="d-flex flex-wrap align-items-center gap-2 small text-body-secondary">
					<span
						className={`d-inline-flex align-items-center gap-1 ${priority.className || ""}`}
						title="Priority"
					>
						{priority.icon && <i aria-hidden className={priority.icon} />}
						<span className="visually-hidden">Priority:</span>
						{priority.label}
					</span>
					<span
						className="badge rounded-pill border text-body-secondary fw-normal"
						title="Size"
					>
						<span className="visually-hidden">Size: </span>
						{size.label}
					</span>
					<span className="ms-auto d-inline-flex align-items-center gap-2">
						<AssigneeStack ids={assigneeIdsOf(issue)} directory={directory} />
						<LocalDate value={issue.createdAt} />
					</span>
				</div>
			</div>
		</li>
	);
};

export default Single;
