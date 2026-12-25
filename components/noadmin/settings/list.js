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
	statusFilter = "",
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

	const {
		isBusy,
		handleDeleteIt,
		handleDeleteAll,
		handleEnableMaintenance,
		handleDisableMaintenance,
		handleEnableInspectElement,
		handleDisableInspectElement,
	} = useAdminListActions({
		list,
		endpoint: "/noadmin/settings",
		noun: "setting",
		nounPlural: "settings",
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
				handleTrashAllFunction=""
				handleDeleteAllFunction={handleDeleteAll}
				classList=""
				handleAllUsageCountEnabled={false}
				handleAllUsageCount={undefined}
				countingAll={false}
				// isDirty={isDirty}
				// saving={saving}
				// handleSave={handleSave}
			/>
			{rows.length > 0 ? (
				<>
					<ul className="list-group list-group-flush">
						{rows.map((setting) => (
							<Single
								key={setting._id}
								object={setting}
								handleDraft={undefined}
								handlePublish={undefined}
								handleTrash={undefined}
								handleSchedule={undefined}
								handleFeature={undefined}
								handleUnfeature={undefined}
								handleDelete={handleDeleteIt}
								handleEnableMaintenance={handleEnableMaintenance}
								handleDisableMaintenance={handleDisableMaintenance}
								handleEnableInspectElement={handleEnableInspectElement}
								handleDisableInspectElement={handleDisableInspectElement}
								isDrafting={false}
								isPublishing={false}
								isTrashing={false}
								isScheduling={false}
								isFeaturing={false}
								isUnfeaturing={false}
								isDeleting={isBusy(setting._id, "delete")}
								isEnablingMaintenance={isBusy(setting._id, "enableMaintenance")}
								isDisablingMaintenance={isBusy(
									setting._id,
									"disableMaintenance",
								)}
								isEnablingInspectElement={isBusy(
									setting._id,
									"enableInspectElement",
								)}
								isDisablingInspectElement={isBusy(
									setting._id,
									"disableInspectElement",
								)}
								leaving={leavingIds.has(setting._id)}
								entering={enteringIds.has(setting._id)}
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
