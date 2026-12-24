import { Suspense } from "react";
import { fetchurl } from "@/helpers/setTokenOnServer";
import List from "@/components/nfabusiness/cards/list";
import { ListSkeleton } from "@/components/nfabusiness/skeletons";

async function getCardHolders(params) {
	const res = await fetchurl(
		`/noadmin/stripe/paymentmethods${params}`,
		"GET",
		"no-cache",
	);
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const NFACardsSearchIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const keyword = awtdSearchParams.keyword || "";
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";
	const keywordQuery =
		keyword !== "" && keyword !== undefined ? `&keyword=${keyword}` : "";

	const holders = getCardHolders(
		`?page=${page}&limit=${limit}&sort=${sort}${keywordQuery}`,
	);

	return (
		<div className="container-fluid px-0">
			<div className="card rounded-0">
				<Suspense
					key={new URLSearchParams(awtdSearchParams).toString()}
					fallback={<ListSkeleton section="cards" rows={limit} />}
				>
					<List
						allLink="/nfabusiness/cards"
						pageText="Cards on file"
						searchOn="/nfabusiness/cards"
						searchedKeyword={keyword}
						objects={holders}
						searchParams={awtdSearchParams}
					/>
				</Suspense>
			</div>
		</div>
	);
};

export default NFACardsSearchIndex;
