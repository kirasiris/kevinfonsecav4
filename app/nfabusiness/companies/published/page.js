import { fetchurl } from "@/helpers/setTokenOnServer";
import NFAStatusesMenu from "@/components/global/globalstatusesmenu";
import List from "@/components/nfabusiness/companies/list";

async function getCompanies(params) {
	const res = await fetchurl(
		`/global/companies${params}&status=published`,
		"GET",
		"no-cache",
	);
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const AdminCompaniesPublishedIndex = async ({ params, searchParams }) => {
	const awtdParams = await params;
	const awtdSearchParams = await searchParams;
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";

	const companies = await getCompanies(
		`?page=${page}&limit=${limit}&sort=${sort}`,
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
				<List
					allLink="/nfabusiness/companies"
					pageText="Companies"
					addLink="/nfabusiness/companies/create"
					searchOn="/nfabusiness/companies"
					searchedKeyword=""
					objects={companies}
					searchParams={awtdSearchParams}
					statusFilter="published"
				/>
			</div>
		</div>
	);
};

export default AdminCompaniesPublishedIndex;
