import { Suspense } from "react";
import { fetchurl } from "@/helpers/setTokenOnServer";
import DiscountsTabs from "@/components/nfabusiness/discounts/tabs";
import List from "@/components/nfabusiness/discounts/list";
import { ListSkeleton } from "@/components/nfabusiness/skeletons";

async function getDiscounts(params) {
	const res = await fetchurl(
		`/noadmin/stripe/discounts${params}`,
		"GET",
		"no-cache",
	);
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const NFADiscountsSearchIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const keyword = awtdSearchParams.keyword || "";
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";
	const keywordQuery =
		keyword !== "" && keyword !== undefined ? `&keyword=${keyword}` : "";

	const discounts = getDiscounts(
		`?page=${page}&limit=${limit}&sort=${sort}${keywordQuery}`,
	);

	return (
		<div className="container-fluid px-0">
			<DiscountsTabs />
			<div className="card rounded-0">
				<Suspense
					key={new URLSearchParams(awtdSearchParams).toString()}
					fallback={<ListSkeleton section="discounts" rows={limit} />}
				>
					<List
						allLink="/nfabusiness/discounts"
						pageText="Discounts"
						addLink="/nfabusiness/discounts/create"
						searchOn="/nfabusiness/discounts"
						searchedKeyword={keyword}
						objects={discounts}
						searchParams={awtdSearchParams}
						statusFilter=""
					/>
				</Suspense>
			</div>
		</div>
	);
};

export default NFADiscountsSearchIndex;
