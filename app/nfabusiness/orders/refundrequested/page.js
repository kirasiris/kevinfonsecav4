import { Suspense } from "react";
import { fetchurl } from "@/helpers/setTokenOnServer";
import OrdersTabs from "@/components/nfabusiness/orders/tabs";
import List from "@/components/nfabusiness/orders/list";
import { ListSkeleton } from "@/components/nfabusiness/skeletons";

// The queue: everything a buyer has asked back and nobody has decided on yet
async function getOrders(params) {
	const res = await fetchurl(
		`/noadmin/stripe/orders${params}&refund.status=requested`,
		"GET",
		"no-cache",
	);
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const NFAOrdersRefundRequestedIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-refund.requestedAt";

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
						pageText="Refunds to decide"
						searchOn=""
						searchedKeyword=""
						objects={orders}
						searchParams={awtdSearchParams}
						refundFilter="requested"
					/>
				</Suspense>
			</div>
		</div>
	);
};

export default NFAOrdersRefundRequestedIndex;
