import { ISSUE_COLUMNS } from "@/helpers/issueboard";
import {
	BOARD_STYLE,
	COLUMN_STYLE,
	IssueCardsSkeleton,
	IssueColumnHeader,
} from "@/components/noadmin/backlogs/skeletons";
import { LoadingStatus } from "@/components/nfabusiness/skeletons";

export const BoardSkeleton = () => {
	return (
		<div className="card-body p-2" aria-busy="true">
			<LoadingStatus text="Loading issues board..." />
			<div className="d-flex gap-2 overflow-hidden pb-1" style={BOARD_STYLE}>
				{ISSUE_COLUMNS.map((column) => (
					<section
						key={column.id}
						className="d-flex flex-column rounded-3 border"
						style={COLUMN_STYLE}
						aria-hidden="true"
					>
						<IssueColumnHeader column={column} />
						<div className="flex-grow-1 overflow-hidden px-2 pb-2">
							<IssueCardsSkeleton label={`${column.label} issues`} />
						</div>
					</section>
				))}
			</div>
		</div>
	);
};

export default BoardSkeleton;
