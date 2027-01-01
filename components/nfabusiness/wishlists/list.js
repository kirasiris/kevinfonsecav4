"use client";
import { useResolved } from "@/helpers/useresolved";
import AdminCardHeaderMenu from "@/components/noadmin/admincardheadermenu";
import {
	useAdminListActions,
	usePagedList,
} from "@/components/noadmin/adminlistactions";
import Single from "./single";
import NumericPagination from "@/layout/numericpagination";
import NothingFoundAlert from "@/layout/nothingfoundalert";

const List = ({
	allLink = "",
	pageText = "",
	addLink = "",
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
		leaveRow,
		finishLeave,
		finishEnter,
	} = list;

	const wishlistId = resolvedObjects?.wishlistId || ``;

	const { isBusy, handleDeleteIt, deletingAll, handleDeleteAll } =
		useAdminListActions({
			list,
			endpoint: "/protected/stripe/wishlists",
			noun: "item",
			nounPlural: "items",
			deletePath: (id) => `${wishlistId}/items/${id}`,
			deleteAllPath: `${wishlistId}/permanently`,
		});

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
				addLink={addLink}
				searchOn={searchOn}
				handleTrashAllFunction=""
				handleDeleteAllFunction={wishlistId ? handleDeleteAll : ""}
				classList=""
				handleAllUsageCountEnabled={false}
				handleAllUsageCount={undefined}
				countingAll={false}
			/>
			{rows.length > 0 ? (
				<>
					<ul
						className="list-group list-group-flush"
						aria-busy={deletingAll || undefined}
					>
						{rows.map((item) => (
							<Single
								key={item._id}
								object={item}
								handleDelete={handleDeleteIt}
								isDeleting={isBusy(item._id, "delete")}
								leaving={leavingIds.has(item._id)}
								entering={enteringIds.has(item._id)}
								onLeft={finishLeave}
								onEntered={finishEnter}
								onDeleted={leaveRow}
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
					<p className="card-footer small mb-0">
						Saving something is not reserving it: the price and what is left in
						stock are read again at checkout.
					</p>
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
