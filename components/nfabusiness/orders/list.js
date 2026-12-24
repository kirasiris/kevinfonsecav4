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
	searchOn = "",
	searchedKeyword = "",
	objects = [],
	searchParams = {},
	refundFilter = "",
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

	const {
		isBusy,
		handleShipIt,
		handleDeliverIt,
		handleRefundIt,
		handleRejectRefundIt,
	} = useAdminListActions({
		list,
		endpoint: "/noadmin/stripe/orders",
		noun: "order",
		nounPlural: "orders",
		refundFilter,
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
						{rows.map((order) => (
							<Single
								key={order._id}
								object={order}
								handleShip={handleShipIt}
								handleDeliver={handleDeliverIt}
								handleRefund={handleRefundIt}
								handleRejectRefund={handleRejectRefundIt}
								isShipping={isBusy(order._id, "ship")}
								isDelivering={isBusy(order._id, "deliver")}
								isRefunding={isBusy(order._id, "refund")}
								isRejecting={isBusy(order._id, "rejectRefund")}
								leaving={leavingIds.has(order._id)}
								entering={enteringIds.has(order._id)}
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
