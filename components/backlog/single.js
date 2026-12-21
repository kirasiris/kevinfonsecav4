"use client";
import LocalDate from "@/components/global/localdate";
import { AssigneeStack } from "@/components/noadmin/backlogs/issueassignees";
import {
	ISSUE_LABELS,
	ISSUE_PRIORITIES,
	ISSUE_SIZES,
	ISSUE_TYPES,
	assigneeIdsOf,
	metaOf,
} from "@/helpers/issueboard";

const CARD_SHADOW = "0 1px 2px rgba(31, 35, 40, 0.08)";

const labelsOf = (issue) =>
	(Array.isArray(issue?.labels) ? issue.labels : [issue?.labels])
		.filter(Boolean)
		.map((id) => metaOf(ISSUE_LABELS, id));

const Single = ({ issue = {}, directory = null, onView = () => {} }) => {
	const type = metaOf(ISSUE_TYPES, issue.issueType);
	const priority = metaOf(ISSUE_PRIORITIES, issue.priority);
	const size = metaOf(ISSUE_SIZES, issue.size);
	const labels = labelsOf(issue);

	return (
		<li className="card" style={{ boxShadow: CARD_SHADOW }}>
			<div className="card-body d-flex flex-column gap-2 p-2">
				<span className="small d-inline-flex align-items-center gap-1">
					<i aria-hidden className={type.icon || "fa-regular fa-circle-dot"} />
					{type.label}
				</span>
				<button
					type="button"
					className="btn btn-link p-0 text-start fw-semibold lh-sm text-break text-decoration-none"
					onClick={() => onView(issue)}
				>
					{issue.title || "Untitled"}
				</button>
				{labels.length > 0 && (
					<ul
						className="list-unstyled d-flex flex-wrap gap-1 mb-0"
						aria-label="Labels"
					>
						{labels.map((label) => (
							<li
								key={label.id}
								className="badge bg-secondary rounded-pill border fw-normal d-inline-flex align-items-center gap-1"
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
				<div className="d-flex flex-wrap align-items-center gap-2 small">
					<span
						className={`d-inline-flex align-items-center gap-1 ${priority.className || ""}`}
						title="Priority"
					>
						{priority.icon && <i aria-hidden className={priority.icon} />}
						<span className="visually-hidden">Priority:</span>
						{priority.label}
					</span>
					<span
						className="badge bg-secondary rounded-pill border fw-normal"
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
