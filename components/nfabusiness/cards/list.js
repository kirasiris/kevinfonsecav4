"use client";
import { useResolved } from "@/helpers/useresolved";
import AdminCardHeaderMenu from "@/components/noadmin/admincardheadermenu";
import { usePagedList } from "@/components/noadmin/adminlistactions";
import Single from "./single";
import NumericPagination from "@/layout/numericpagination";
import NothingFoundAlert from "@/layout/nothingfoundalert";

const List = ({
	allLink = "",
	pageText = "",
	searchOn = "",
	searchedKeyword = "",
	objects = [],
	searchParams = {},
}) => {
	const resolvedObjects = useResolved(objects);
	const list = usePagedList({ objects: resolvedObjects, searchParams });
	const {
		rows,
		visibleCount,
		visibleCountAll,
		leavingIds,
		enteringIds,
		currentPage,
		totalPages,
		loadError,
		finishLeave,
		finishEnter,
	} = list;

	const emptyText =
		loadError ||
		(searchedKeyword
			? `Nothing found with "${searchedKeyword}"`
			: "Nothing found");

	return (
		<>
			<AdminCardHeaderMenu
				stripeChargesEnabled={false}
				allLink={allLink}
				pageText={pageText}
				currentResults={visibleCount}
				totalResults={visibleCountAll}
				addLink=""
				searchOn={searchOn}
				handleTrashAllFunction=""
				handleDeleteAllFunction=""
				classList=""
				handleAllUsageCountEnabled={false}
				handleAllUsageCount={undefined}
				countingAll={false}
			/>
			{rows.length > 0 ? (
				<>
					<ul className="list-group list-group-flush">
						{rows.map((holder) => (
							<Single
								key={holder._id}
								object={holder}
								leaving={leavingIds.has(holder._id)}
								entering={enteringIds.has(holder._id)}
								onLeft={finishLeave}
								onEntered={finishEnter}
							/>
						))}
						<li className="list-group-item">
							{currentPage}&nbsp;/&nbsp;
							{totalPages}
						</li>
					</ul>
					<NumericPagination
						totalPages={totalPages}
						searchParams={searchParams}
						siblings={1}
					/>
				</>
			) : (
				<NothingFoundAlert
					classList="alert-danger rounded-0 m-0 border-0"
					text={emptyText}
				/>
			)}
		</>
	);
};

export default List;
