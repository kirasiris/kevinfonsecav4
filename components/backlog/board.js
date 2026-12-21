"use client";
import { useId, useMemo, useState } from "react";
import Single from "./single";
import IssueReadModal from "@/components/noadmin/backlogs/issuereadmodal";
import {
	BOARD_STYLE,
	COLUMN_STYLE,
	IssueColumnHeader,
} from "@/components/noadmin/backlogs/skeletons";

const Board = ({ columns = [], users = [], keyword = "" }) => {
	const baseId = useId();
	const [issue, setIssue] = useState(null);
	const [show, setShow] = useState(false);

	const byId = useMemo(
		() => new Map(users.map((user) => [user._id, user])),
		[users],
	);

	const openIssue = (next) => {
		setIssue(next);
		setShow(true);
	};

	return (
		<>
			<div className="d-flex gap-2 overflow-x-auto pb-1" style={BOARD_STYLE}>
				{columns.map((column) => {
					const titleId = `${baseId}-${column.id}`;

					return (
						<section
							key={column.id}
							className="d-flex flex-column rounded-3 border"
							style={COLUMN_STYLE}
							aria-labelledby={titleId}
						>
							<IssueColumnHeader
								column={column}
								titleId={titleId}
								count={column.total}
							/>
							<div className="flex-grow-1 overflow-y-auto px-2 pb-2">
								{column.items.length > 0 ? (
									<ul
										className="list-unstyled d-flex flex-column gap-2 mb-0 pt-1"
										aria-label={`${column.label} issues`}
									>
										{column.items.map((item) => (
											<Single
												key={item._id}
												issue={item}
												directory={byId}
												onView={openIssue}
											/>
										))}
									</ul>
								) : (
									<p
										className="small text-center rounded-2 border py-4 mb-0"
										style={{ borderStyle: "dashed" }}
									>
										{keyword ? "Nothing matches" : "No issues"}
									</p>
								)}
							</div>
						</section>
					);
				})}
			</div>
			<IssueReadModal
				issue={issue}
				show={show}
				directory={{ byId }}
				onHide={() => setShow(false)}
				onExited={() => setIssue(null)}
			/>
		</>
	);
};

export default Board;
