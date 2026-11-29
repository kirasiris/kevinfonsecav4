import { fetchurl } from "@/helpers/setTokenOnServer";
import NFAStatusesMenu from "@/components/global/globalstatusesmenu";
import List from "@/components/nfabusiness/acquisitionsdisposals/list";

async function getAcquisitionsDisposals(params) {
	const res = await fetchurl(
		`/global/weaponacquisitionsdisposals${params}`,
		"GET",
		"no-cache",
	);
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const NFAAcquisitionDisposalsSearchIndex = async ({ params, searchParams }) => {
	const awtdParams = await params;
	const awtdSearchParams = await searchParams;
	const keyword = awtdSearchParams.keyword || "";
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-orderingNumber";
	const keywordQuery =
		keyword !== "" && keyword !== undefined ? `&keyword=${keyword}` : "";

	const acquisitionsdisposals = await getAcquisitionsDisposals(
		`?page=${page}&limit=${limit}&sort=${sort}${keywordQuery}`,
	);

	return (
		<div className="container-fluid px-0">
			<NFAStatusesMenu
				allLink="/nfabusiness/acquisitionsdisposals"
				publishedLink=""
				draftLink=""
				scheduledLink=""
				trashedLink=""
				filledLink=""
				categoriesLink=""
				categoryType=""
				pendingLink="/nfabusiness/acquisitionsdisposals/pending"
				fbiDeniedLink="/nfabusiness/acquisitionsdisposals/fbidenied"
				acquiredLink="/nfabusiness/acquisitionsdisposals/acquired"
				disposedLink="/nfabusiness/acquisitionsdisposals/disposed"
				activatedLink=""
				disactivatedLink=""
			/>
			<div className="card rounded-0">
				<List
					allLink="/nfabusiness/acquisitionsdisposals"
					pageText="Acquisitions and Disposals"
					addLink="/nfabusiness/acquisitionsdisposals/create"
					searchOn="/nfabusiness/acquisitionsdisposals"
					searchedKeyword={keyword}
					objects={acquisitionsdisposals}
					searchParams={awtdSearchParams}
					statusFilter=""
				/>
			</div>
		</div>
	);
};

export default NFAAcquisitionDisposalsSearchIndex;
