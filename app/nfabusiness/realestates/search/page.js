import { Suspense } from "react";
import { fetchurl, getUserOnServer } from "@/helpers/setTokenOnServer";
import NFAStatusesMenu from "@/components/global/globalstatusesmenu";
import List from "@/components/nfabusiness/realestates/list";
import { ListSkeleton } from "@/components/nfabusiness/skeletons";

async function getRealEstates(params) {
	const res = await fetchurl(
		`/global/realestates${params}&postType=realestate`,
		"GET",
		"no-cache",
	);
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const NFARealEstatesSearchIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const keyword = awtdSearchParams.keyword || "";
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";
	const keywordQuery =
		keyword !== "" && keyword !== undefined ? `&keyword=${keyword}` : "";

	const auth = await getUserOnServer();
	const realestates = getRealEstates(
		`?page=${page}&limit=${limit}&sort=${sort}${keywordQuery}`,
	);

	return (
		<div className="container-fluid px-0">
			<NFAStatusesMenu
				allLink="/nfabusiness/realestates"
				publishedLink="/nfabusiness/realestates/published"
				draftLink="/nfabusiness/realestates/draft"
				scheduledLink="/nfabusiness/realestates/scheduled"
				trashedLink="/nfabusiness/realestates/trashed"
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
					fallback={<ListSkeleton section="realestates" rows={limit} />}
				>
					<List
						stripeChargesEnabled={auth?.userStripeChargesEnabled}
						allLink="/nfabusiness/realestates"
						pageText="Real Estates"
						addLink="/nfabusiness/realestates/create"
						searchOn="/nfabusiness/realestates"
						searchedKeyword={keyword}
						objects={realestates}
						searchParams={awtdSearchParams}
						statusFilter=""
						postType="realestate"
					/>
				</Suspense>
			</div>
		</div>
	);
};

export default NFARealEstatesSearchIndex;
