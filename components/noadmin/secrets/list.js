"use client";
import { useResolved } from "@/helpers/useresolved";
import AdminCardHeaderMenu from "@/components/noadmin/admincardheadermenu";
import {
	useAdminListActions,
	useLoadMore,
	usePagedList,
} from "@/components/noadmin/adminlistactions";
import Single from "./single";
import LoadMoreFooter from "@/components/noadmin/loadmorefooter";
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
	nsfwFilter = "",
	loadMoreUrl = "",
}) => {
	const resolvedObjects = useResolved(objects);
	const list = usePagedList({
		objects: resolvedObjects,
		searchParams,
		keepLoaded: true,
	});
	const {
		rows,
		visibleCount,
		visibleCountAll,
		leavingIds,
		enteringIds,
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
		endpoint: "/noadmin/secrets",
		noun: "secret",
		nounPlural: "secrets",
		statusFilter,
	});

	const { hasMore, loading, error, loadMore } = useLoadMore({
		list,
		url: loadMoreUrl,
	});

	const filterText =
		nsfwFilter === "true"
			? " among NSFW secrets"
			: nsfwFilter === "false"
				? " among safe for work secrets"
				: "";
	const emptyText =
		loadError ||
		(searchedKeyword
			? `Nothing found with "${searchedKeyword}"${filterText}`
			: `Nothing found${filterText}`);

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
					<ul
						className="list-group list-group-flush"
						aria-busy={trashingAll || deletingAll || loading || undefined}
					>
						{rows.map((secret) => (
							<Single
								key={secret._id}
								object={secret}
								handleDraft={handleDraftIt}
								handlePublish={handlePublishIt}
								handleTrash={handleTrashIt}
								handleDelete={handleDeleteIt}
								isDrafting={isBusy(secret._id, "draft")}
								isPublishing={isBusy(secret._id, "publish")}
								isTrashing={isBusy(secret._id, "trash")}
								isDeleting={isBusy(secret._id, "delete")}
								leaving={leavingIds.has(secret._id)}
								entering={enteringIds.has(secret._id)}
								onLeft={finishLeave}
								onEntered={finishEnter}
								onDeleted={leaveRow}
							/>
						))}
					</ul>
					<LoadMoreFooter
						hasMore={hasMore}
						loading={loading}
						error={error}
						loadMore={loadMore}
						shown={visibleCount}
						total={visibleCountAll}
						noun="secrets"
						paused={trashingAll || deletingAll}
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
