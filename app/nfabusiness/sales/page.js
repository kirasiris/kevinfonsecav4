import { Suspense } from "react";
import { fetchurl } from "@/helpers/setTokenOnServer";
import List from "@/components/nfabusiness/sales/list";
import { ListSkeleton } from "@/components/nfabusiness/skeletons";

async function getSales(params) {
	const res = await fetchurl(
		`/noadmin/stripe/orders/sales${params}`,
		"GET",
		"no-cache",
	);
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

/**
 * The orders list read the other way round: one row per seller per order,
 * for the whole shop. Orders answer "what did this buyer pay for", sales
 * answer "who sold what and what is still owed on it"
 */
const NFASalesIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";
	// Narrowing to one seller is the only filter here, and it is optional:
	// without it the shop sees everybody's sales
	const seller = awtdSearchParams.seller
		? `&seller=${awtdSearchParams.seller}`
		: "";
	const company = awtdSearchParams.company
		? `&company=${awtdSearchParams.company}`
		: "";

	const sales = getSales(
		`?page=${page}&limit=${limit}&sort=${sort}${seller}${company}`,
	);

	return (
		<div className="container-fluid px-0">
			<div className="card rounded-0">
				<Suspense
					key={new URLSearchParams(awtdSearchParams).toString()}
					fallback={<ListSkeleton section="sales" rows={limit} />}
				>
					<List
						allLink="/nfabusiness/sales"
						pageText="Sales"
						objects={sales}
						searchParams={awtdSearchParams}
					/>
				</Suspense>
			</div>
		</div>
	);
};

export default NFASalesIndex;
