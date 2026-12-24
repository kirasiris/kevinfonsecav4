import { Suspense } from "react";
import { fetchurl } from "@/helpers/setTokenOnServer";
import ApiTokensTabs from "@/components/nfabusiness/apitokens/tabs";
import List from "@/components/nfabusiness/apitokens/list";
import { ListSkeleton } from "@/components/nfabusiness/skeletons";

// Secrets that were replaced, revoked or turned off with their account. They
// are kept so the history of what was issued when can still be read
async function getApiTokens(params) {
	const res = await fetchurl(
		`/noadmin/stripe/apitokens${params}&active=false`,
		"GET",
		"no-cache",
	);
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const NFAApiTokensDisactivatedIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";

	const apitokens = getApiTokens(`?page=${page}&limit=${limit}&sort=${sort}`);

	return (
		<div className="container-fluid px-0">
			<ApiTokensTabs />
			<div className="card rounded-0">
				<Suspense
					key={new URLSearchParams(awtdSearchParams).toString()}
					fallback={<ListSkeleton section="apitokens" rows={limit} />}
				>
					<List
						allLink="/nfabusiness/apitokens"
						pageText="Revoked API tokens"
						searchOn="/nfabusiness/apitokens"
						searchedKeyword=""
						objects={apitokens}
						searchParams={awtdSearchParams}
						statusFilter="revoked"
					/>
				</Suspense>
			</div>
		</div>
	);
};

export default NFAApiTokensDisactivatedIndex;
