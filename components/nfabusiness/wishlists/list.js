// "use client";
// import { useState } from "react";
// import Link from "next/link";
// import { useRouter } from "next/navigation";
// import Globalcontent from "@/layout/content";
// import DeleteAllModal from "@/components/global/deleteallmodal";
// import { clearWishlist, removeItemFromWishlist } from "@/helpers/wishlistapi";
// import Single from "./single";

// /**
//  * What the signed in buyer has saved for later.
//  *
//  * The list is one document on the API, so there is nothing to page through:
//  * the rows are held here and patched as they are removed, and the server is
//  * only re-read once the user leaves or refreshes the page.
//  */
// const List = ({ wishlist = {}, loadError = "" }) => {
// 	const router = useRouter();

// 	const [objects, setObjects] = useState(wishlist?.items || []);
// 	const [totalResults, setTotalResults] = useState(
// 		wishlist?.items?.length || 0,
// 	);

// 	const wishlistId = wishlist?._id;

// 	const handleRemove = (itemId) => removeItemFromWishlist(wishlistId, itemId);

// 	const handleClear = () => clearWishlist(wishlistId);

// 	return (
// 		<div className="row">
// 			<Globalcontent classList="col-lg-9">
// 				<div className="card mb-4">
// 					<div className="card-header d-flex flex-wrap align-items-center justify-content-between gap-2">
// 						<span>Saved&nbsp;for&nbsp;later&nbsp;({totalResults})</span>
// 						{wishlistId && objects.length > 0 && (
// 							<DeleteAllModal
// 								action={handleClear}
// 								text="Empty the list"
// 								message="Everything you have saved will be removed. The items themselves stay in the shop."
// 								onDeleted={() => {
// 									setObjects([]);
// 									setTotalResults(0);
// 									router.refresh();
// 								}}
// 							/>
// 						)}
// 					</div>
// 					<div className="card-body">
// 						{loadError ? (
// 							<div className="alert alert-danger mb-0" role="alert">
// 								{loadError}
// 							</div>
// 						) : objects.length === 0 ? (
// 							<>
// 								<p className="text-secondary">
// 									You have not saved anything yet. Open any product and choose{" "}
// 									<strong>Save for later</strong> to keep it here.
// 								</p>
// 								<Link
// 									href={{ pathname: `/store`, query: {} }}
// 									className="btn btn-light btn-sm text-uppercase"
// 								>
// 									Browse the shop
// 								</Link>
// 							</>
// 						) : (
// 							<ul className="list-unstyled mb-0">
// 								{objects.map((object) => (
// 									<Single
// 										key={object._id}
// 										object={object}
// 										objects={objects}
// 										setObjects={setObjects}
// 										setTotalResults={setTotalResults}
// 										handleRemove={handleRemove}
// 										onRemoved={() => router.refresh()}
// 									/>
// 								))}
// 							</ul>
// 						)}
// 					</div>
// 					{objects.length > 0 && (
// 						<div className="card-footer text-secondary small">
// 							Saving something is not reserving it: the price and what is left
// 							in stock are read again at checkout.
// 						</div>
// 					)}
// 				</div>
// 			</Globalcontent>
// 		</div>
// 	);
// };

// export default List;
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
		handleDraftIt,
		handlePublishIt,
		handleTrashIt,
		handleScheduleIt,
		handleDeleteIt,
		trashingAll,
		deletingAll,
		handleTrashAll,
		handleDeleteAll,
	} = useAdminListActions({
		list,
		endpoint: "/protected/stripe/wishlists",
		noun: "wishlist",
		nounPlural: "wishlists",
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
				// isDirty={isDirty}
				// saving={saving}
				// handleSave={handleSave}
			/>
			{rows.length > 0 ? (
				<>
					<ul
						className="list-group list-group-flush"
						aria-busy={trashingAll || deletingAll || undefined}
					>
						{rows.map((company) => (
							<Single
								key={wishlist._id}
								object={company}
								handleDraft={handleDraftIt}
								handlePublish={handlePublishIt}
								handleTrash={handleTrashIt}
								handleSchedule={handleScheduleIt}
								handleFeature={undefined}
								handleUnfeature={undefined}
								handleDelete={handleDeleteIt}
								isDrafting={isBusy(wishlist._id, "draft")}
								isPublishing={isBusy(wishlist._id, "publish")}
								isTrashing={isBusy(wishlist._id, "trash")}
								isScheduling={isBusy(wishlist._id, "schedule")}
								isFeaturing={false}
								isUnfeaturing={false}
								isDeleting={isBusy(wishlist._id, "delete")}
								leaving={leavingIds.has(wishlist._id)}
								entering={enteringIds.has(wishlist._id)}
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
