"use client";
import { useSyncExternalStore } from "react";
import AdminCardHeaderMenu from "@/components/noadmin/admincardheadermenu";
import {
	useAdminListActions,
	usePagedList,
} from "@/components/noadmin/adminlistactions";
import Single from "./single";
import NumericPagination from "@/layout/numericpagination";
import NothingFoundAlert from "@/layout/nothingfoundalert";

const subscribe = () => () => {};

// Same idea as LocalDate: the server (UTC on Vercel) and the hydrating browser
// both group and date the entries in UTC, then the viewer's own time zone takes
// over, so an entry posted late on the last day of a month can't break
// hydration and still ends up under the month the viewer expects.
const useDisplayTimeZone = () =>
	useSyncExternalStore(
		subscribe,
		() => undefined,
		() => "UTC",
	);

const monthOf = (value, timeZone) => {
	const date = new Date(value);
	return Number.isNaN(date.getTime())
		? "Undated"
		: date.toLocaleDateString("en-US", {
				month: "long",
				year: "numeric",
				timeZone,
			});
};

// Each month keeps its entries in the order the API sorted them.
const groupByMonth = (rows, timeZone) => {
	const months = new Map();
	for (const row of rows) {
		const month = monthOf(row.createdAt, timeZone);
		if (!months.has(month)) months.set(month, []);
		months.get(month).push(row);
	}
	return [...months];
};

const List = ({
	allLink = "",
	pageText = "",
	addLink = "",
	searchOn = "",
	searchedKeyword = "",
	objects = [],
	searchParams = {},
	statusFilter = "",
}) => {
	const timeZone = useDisplayTimeZone();
	const list = usePagedList({ objects, searchParams });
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

	const {
		isBusy,
		handleDraftIt,
		handlePublishIt,
		handleTrashIt,
		handleDeleteIt,
		trashingAll,
		deletingAll,
		handleTrashAll,
		handleDeleteAll,
	} = useAdminListActions({
		list,
		endpoint: "/noadmin/changelogs",
		noun: "changelog",
		statusFilter,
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
				handleTrashAllFunction={handleTrashAll}
				handleDeleteAllFunction={handleDeleteAll}
				classList=""
				handleAllUsageCountEnabled={false}
				handleAllUsageCount={undefined}
				countingAll={false}
			/>
			{rows.length > 0 ? (
				<>
					<div aria-busy={trashingAll || deletingAll || undefined}>
						{groupByMonth(rows, timeZone).map(([month, changelogs], index) => (
							<div key={month}>
								<h2
									className={`mb-0 px-3 py-2 bg-body-tertiary border-bottom text-body-secondary text-uppercase fw-semibold${index > 0 ? " border-top" : ""}`}
									style={{ fontSize: "0.75rem", letterSpacing: "0.08em" }}
								>
									{month}
								</h2>
								<ol className="list-group list-group-flush">
									{changelogs.map((changelog) => (
										<Single
											key={changelog._id}
											object={changelog}
											timeZone={timeZone}
											handleDraft={handleDraftIt}
											handlePublish={handlePublishIt}
											handleTrash={handleTrashIt}
											handleDelete={handleDeleteIt}
											isDrafting={isBusy(changelog._id, "draft")}
											isPublishing={isBusy(changelog._id, "publish")}
											isTrashing={isBusy(changelog._id, "trash")}
											isDeleting={isBusy(changelog._id, "delete")}
											leaving={leavingIds.has(changelog._id)}
											entering={enteringIds.has(changelog._id)}
											onLeft={finishLeave}
											onEntered={finishEnter}
											onDeleted={leaveRow}
										/>
									))}
								</ol>
							</div>
						))}
						<p className="mb-0 px-3 py-2 border-top">
							{currentPage}&nbsp;/&nbsp;
							{totalPages}
						</p>
					</div>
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
