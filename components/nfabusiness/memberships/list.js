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
import OnboardingLink from "@/components/nfabusiness/onboardinglink";

const List = ({
	stripeChargesEnabled = false,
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
		handleActivateIt,
		handleDisactivateIt,
		handleDeleteIt,
		deletingAll,
		handleDeleteAll,
	} = useAdminListActions({
		list,
		endpoint: "/noadmin/stripe/memberships",
		noun: "membership",
		nounPlural: "memberships",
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
				// A membership has no status, so the API's "trash all" changes nothing.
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
				stripeChargesEnabled ? (
					<>
						<ul
							className="list-group list-group-flush"
							aria-busy={deletingAll || undefined}
						>
							{rows.map((membership) => (
								<Single
									key={membership._id}
									object={membership}
									handleActivate={handleActivateIt}
									handleDisactivate={handleDisactivateIt}
									handleDelete={handleDeleteIt}
									isActivating={isBusy(membership._id, "activate")}
									isDisactivating={isBusy(membership._id, "disactivate")}
									isDeleting={isBusy(membership._id, "delete")}
									leaving={leavingIds.has(membership._id)}
									entering={enteringIds.has(membership._id)}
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
						<p className="text-center text-uppercase text-decoration-underline text-bg-primary">
							NOTE: You need to disactivate them first in order to delete them.
						</p>
						<p className="text-center text-uppercase text-decoration-underline text-bg-primary">
							Furthermore if prices are attached, you will need to archive said
							prices on Stripe directly!
						</p>
						<p>YOU CANNOT DELETE PRICES ON BACKEND, I TRIED!</p>
					</>
				) : (
					<OnboardingLink />
				)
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
