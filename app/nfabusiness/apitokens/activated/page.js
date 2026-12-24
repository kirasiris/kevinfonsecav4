import { Suspense } from "react";
import { fetchurl } from "@/helpers/setTokenOnServer";
import ApiTokensTabs from "@/components/nfabusiness/apitokens/tabs";
import List from "@/components/nfabusiness/apitokens/list";
import { ListSkeleton } from "@/components/nfabusiness/skeletons";

// The secrets that would work if somebody called with them right now
async function getApiTokens(params) {
	const res = await fetchurl(
		`/noadmin/stripe/apitokens${params}&active=true`,
		"GET",
		"no-cache",
	);
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const NFAApiTokensActivatedIndex = async ({ params, searchParams }) => {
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
						pageText="Live API tokens"
						searchOn="/nfabusiness/apitokens"
						searchedKeyword=""
						objects={apitokens}
						searchParams={awtdSearchParams}
						statusFilter="active"
					/>
				</Suspense>
			</div>
		</div>
	);
};

export default NFAApiTokensActivatedIndex;
