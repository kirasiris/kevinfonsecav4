"use client";
import Link from "next/link";
import { useResolved } from "@/helpers/useresolved";
import AdminCardHeaderMenu from "@/components/noadmin/admincardheadermenu";
import { usePagedList } from "@/components/noadmin/adminlistactions";
import Single from "./single";
import NumericPagination from "@/layout/numericpagination";
import NothingFoundAlert from "@/layout/nothingfoundalert";

/**
 * Every sale in the shop, whoever made it.
 *
 * Deliberately not scoped to the account reading it: the shop sees what each
 * seller sold even when the goods were listed by somebody else entirely. A
 * seller reading their own is the dashboard on the storefront, not this
 */
const List = ({
	allLink = "/nfabusiness/sales",
	pageText = "Sales",
	objects = [],
	searchParams = {},
}) => {
	const resolvedObjects = useResolved(objects);
	const list = usePagedList({ objects: resolvedObjects, searchParams });
	const {
		rows,
		visibleCount,
		visibleCountAll,
		enteringIds,
		currentPage,
		totalPages,
		loadError,
		finishEnter,
	} = list;

	const sellerFilter = searchParams?.seller || "";

	// Added up by the API over every sale the filters matched, so page three
	// of a seller's sales still says what that seller is owed in total
	const totals = resolvedObjects?.totals;

	return (
		<>
			<AdminCardHeaderMenu
				stripeChargesEnabled={false}
				allLink={allLink}
				pageText={pageText}
				currentResults={visibleCount}
				totalResults={visibleCountAll}
				addLink=""
				searchOn=""
				handleTrashAllFunction=""
				handleDeleteAllFunction=""
				classList=""
				handleAllUsageCountEnabled={false}
				handleAllUsageCount={undefined}
				countingAll={false}
			/>
			{totals?.sales > 0 && (
				<div className="card-body border-bottom py-3">
					<div className="row g-3">
						<div className="col-6 col-lg-3">
							<span className="small text-body-secondary d-block">
								Revenue{sellerFilter ? `, this seller` : ``}
							</span>
							<strong className="fs-4">{totals.net.inHumanFormat}</strong>
						</div>
						<div className="col-6 col-lg-3">
							<span className="small text-body-secondary d-block">Sold</span>
							<strong className="fs-4">{totals.gross.inHumanFormat}</strong>
						</div>
						<div className="col-6 col-lg-3">
							<span className="small text-body-secondary d-block">
								Refunded
							</span>
							<strong className="fs-4">
								{totals.refunded.inCentsFormat > 0 ? `-` : ``}
								{totals.refunded.inHumanFormat}
							</strong>
						</div>
						<div className="col-6 col-lg-3">
							<span className="small text-body-secondary d-block">Units</span>
							<strong className="fs-4">
								{totals.quantity.toLocaleString()}
							</strong>
							<span className="small text-body-secondary">
								&nbsp;over&nbsp;{totals.sales.toLocaleString()}&nbsp;
								{totals.sales === 1 ? `sale` : `sales`}
							</span>
						</div>
					</div>
				</div>
			)}
			{sellerFilter && (
				<div className="card-body border-bottom py-2">
					<span className="me-2">Showing one seller only</span>
					<Link
						href={{
							pathname: allLink,
							query: { page: 1, limit: searchParams?.limit || 10 },
						}}
						className="btn btn-sm btn-outline-secondary"
					>
						Show&nbsp;everyone
					</Link>
				</div>
			)}
			{rows.length > 0 ? (
				<>
					<ul className="list-group list-group-flush">
						{rows.map((sale) => (
							<Single
								key={sale._id}
								object={sale}
								entering={enteringIds.has(sale._id)}
								onEntered={finishEnter}
								sellerFilter={sellerFilter}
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
					text={loadError || "Nothing has been sold yet"}
				/>
			)}
		</>
	);
};

export default List;
