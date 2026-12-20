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

	const {
		isBusy,
		handleAssignStripeCustomerId,
		handleAssignStripeAccountId,
		handleAssignStripeId,
		handleUpdateStripeSellerAccount,
		handleAssignStripeOnBoardingLink,
		handleAssignReferralCode,
		handleDeleteIt,
		deletingAll,
		handleDeleteAll,
	} = useAdminListActions({
		list,
		endpoint: "/noadmin/users",
		noun: "user",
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
				// Users have no status and no trash route, only permanent deletes.
				handleTrashAllFunction=""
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
						aria-busy={deletingAll || undefined}
					>
						{rows.map((user) => (
							<Single
								key={user._id}
								object={user}
								handleAssignStripeCustomerId={handleAssignStripeCustomerId}
								handleAssignStripeAccountId={handleAssignStripeAccountId}
								handleAssignStripeId={handleAssignStripeId}
								handleUpdateStripeSellerAccount={
									handleUpdateStripeSellerAccount
								}
								handleAssignStripeOnBoardingLink={
									handleAssignStripeOnBoardingLink
								}
								handleAssignReferralCode={handleAssignReferralCode}
								handleDelete={handleDeleteIt}
								isAssigningStripeCustomerId={isBusy(
									user._id,
									"assignStripeCustomerId",
								)}
								isAssigningStripeAccountId={isBusy(
									user._id,
									"assignStripeAccountId",
								)}
								isAssigningStripeId={isBusy(user._id, "assignStripeId")}
								isUpdatingStripeSellerAccount={isBusy(
									user._id,
									"updateStripeSellerAccount",
								)}
								isAssigningStripeOnBoardingLink={isBusy(
									user._id,
									"assignStripeOnBoardingLink",
								)}
								isAssigningReferralCode={isBusy(user._id, "assignReferralCode")}
								isDeleting={isBusy(user._id, "delete")}
								leaving={leavingIds.has(user._id)}
								entering={enteringIds.has(user._id)}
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
