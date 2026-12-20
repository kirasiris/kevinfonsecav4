import { Suspense } from "react";
import { fetchurl, getUserOnServer } from "@/helpers/setTokenOnServer";
import NFAStatusesMenu from "@/components/global/globalstatusesmenu";
import List from "@/components/nfabusiness/products/list";
import { ListSkeleton } from "@/components/nfabusiness/skeletons";

async function getProducts(params) {
	const res = await fetchurl(
		`/global/products${params}&postType=product`,
		"GET",
		"no-cache",
	);
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const NFAProductsSearchIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const keyword = awtdSearchParams.keyword || "";
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";
	const keywordQuery =
		keyword !== "" && keyword !== undefined ? `&keyword=${keyword}` : "";

	const auth = await getUserOnServer();
	const products = getProducts(
		`?page=${page}&limit=${limit}&sort=${sort}${keywordQuery}`,
	);

	return (
		<div className="container-fluid px-0">
			<NFAStatusesMenu
				allLink="/nfabusiness/products"
				publishedLink="/nfabusiness/products/published"
				draftLink="/nfabusiness/products/draft"
				scheduledLink="/nfabusiness/products/scheduled"
				trashedLink="/nfabusiness/products/trashed"
				filledLink=""
				categoriesLink=""
				categoryType=""
				pendingLink=""
				fbiDeniedLink=""
				acquiredLink=""
				disposedLink=""
				activatedLink=""
				disactivatedLink=""
			/>
			<div className="card rounded-0">
				<Suspense
					key={new URLSearchParams(awtdSearchParams).toString()}
					fallback={<ListSkeleton section="products" rows={limit} />}
				>
					<List
						stripeChargesEnabled={auth?.userStripeChargesEnabled}
						allLink="/nfabusiness/products"
						pageText="Products"
						addLink="/nfabusiness/products/create"
						searchOn="/nfabusiness/products"
						searchedKeyword={keyword}
						objects={products}
						searchParams={awtdSearchParams}
						statusFilter=""
						postType="product"
					/>
				</Suspense>
			</div>
		</div>
	);
};

export default NFAProductsSearchIndex;
