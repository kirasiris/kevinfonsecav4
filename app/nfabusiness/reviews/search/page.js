import { fetchurl } from "@/helpers/setTokenOnServer";
import NFAStatusesMenu from "@/components/global/globalstatusesmenu";
import List from "@/components/nfabusiness/reviews/list";

async function getReviews(params) {
	const res = await fetchurl(
		`/global/comments${params}&postType=review`,
		"GET",
		"no-cache",
	);
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const NFAReviewsSearchIndex = async ({ params, searchParams }) => {
	const awtdParams = await params;
	const awtdSearchParams = await searchParams;
	const keyword = awtdSearchParams.keyword || "";
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";
	const keywordQuery =
		keyword !== "" && keyword !== undefined ? `&keyword=${keyword}` : "";

	const reviews = await getReviews(
		`?page=${page}&limit=${limit}&sort=${sort}${keywordQuery}`,
	);

	return (
		<div className="container-fluid px-0">
			<NFAStatusesMenu
				allLink="/nfabusiness/reviews"
				publishedLink="/nfabusiness/reviews/published"
				draftLink="/nfabusiness/reviews/draft"
				scheduledLink="/nfabusiness/reviews/scheduled"
				trashedLink="/nfabusiness/reviews/trashed"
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
				<List
					allLink="/nfabusiness/reviews"
					pageText="Reviews"
					addLink="/nfabusiness/reviews/create"
					searchOn="/nfabusiness/reviews"
					searchedKeyword={keyword}
					objects={reviews}
					searchParams={awtdSearchParams}
					statusFilter=""
					postType="review"
				/>
			</div>
		</div>
	);
};

export default NFAReviewsSearchIndex;
