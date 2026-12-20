import { Suspense } from "react";
import { fetchurl } from "@/helpers/setTokenOnServer";
import NFAStatusesMenu from "@/components/global/globalstatusesmenu";
import List from "@/components/nfabusiness/companies/list";
import { ListSkeleton } from "@/components/nfabusiness/skeletons";

async function getCompanies(params) {
	const res = await fetchurl(`/global/companies${params}`, "GET", "no-cache");
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const AdminCompaniesSearchIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const keyword = awtdSearchParams.keyword || "";
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";
	const keywordQuery =
		keyword !== "" && keyword !== undefined ? `&keyword=${keyword}` : "";

	const companies = getCompanies(
		`?page=${page}&limit=${limit}&sort=${sort}${keywordQuery}`,
	);

	return (
		<div className="container-fluid px-0">
			<NFAStatusesMenu
				allLink="/nfabusiness/companies"
				publishedLink="/nfabusiness/companies/published"
				draftLink="/nfabusiness/companies/draft"
				scheduledLink="/nfabusiness/companies/scheduled"
				trashedLink="/nfabusiness/companies/trashed"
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
					fallback={<ListSkeleton section="companies" rows={limit} />}
				>
					<List
						allLink="/nfabusiness/companies"
						pageText="Companies"
						addLink="/nfabusiness/companies/create"
						searchOn="/nfabusiness/companies"
						searchedKeyword={keyword}
						objects={companies}
						searchParams={awtdSearchParams}
						statusFilter=""
					/>
				</Suspense>
			</div>
		</div>
	);
};

export default AdminCompaniesSearchIndex;
