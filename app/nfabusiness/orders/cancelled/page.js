import { Suspense } from "react";
import { fetchurl } from "@/helpers/setTokenOnServer";
import OrdersTabs from "@/components/nfabusiness/orders/tabs";
import List from "@/components/nfabusiness/orders/list";
import { ListSkeleton } from "@/components/nfabusiness/skeletons";

// Never paid for, or dropped before it was
async function getOrders(params) {
	const res = await fetchurl(
		`/noadmin/stripe/orders${params}&status=cancelled`,
		"GET",
		"no-cache",
	);
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const NFAOrdersCancelledIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";

	const orders = getOrders(`?page=${page}&limit=${limit}&sort=${sort}`);

	return (
		<div className="container-fluid px-0">
			<OrdersTabs />
			<div className="card rounded-0">
				<Suspense
					key={new URLSearchParams(awtdSearchParams).toString()}
					fallback={<ListSkeleton section="orders" rows={limit} />}
				>
					<List
						allLink="/nfabusiness/orders"
						pageText="Cancelled orders"
						searchOn=""
						searchedKeyword=""
						objects={orders}
						searchParams={awtdSearchParams}
						refundFilter=""
					/>
				</Suspense>
			</div>
		</div>
	);
};

export default NFAOrdersCancelledIndex;
