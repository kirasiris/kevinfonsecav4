import { Suspense } from "react";
import { fetchurl } from "@/helpers/setTokenOnServer";
import NFAStatusesMenu from "@/components/global/globalstatusesmenu";
import List from "@/components/nfabusiness/serviceemails/list";
import { ListSkeleton } from "@/components/nfabusiness/skeletons";

async function getServiceEmails(params) {
	const res = await fetchurl(
		`/global/contactemails${params}&postType=service`,
		"GET",
		"no-cache",
	);
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const NFAServiceEmailsSearchIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const keyword = awtdSearchParams.keyword || "";
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";
	const keywordQuery =
		keyword !== "" && keyword !== undefined ? `&keyword=${keyword}` : "";

	const serviceemails = getServiceEmails(
		`?page=${page}&limit=${limit}&sort=${sort}${keywordQuery}`,
	);

	return (
		<div className="container-fluid px-0">
			<NFAStatusesMenu
				allLink="/nfabusiness/serviceemails"
				publishedLink=""
				draftLink=""
				scheduledLink=""
				trashedLink=""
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
					fallback={<ListSkeleton section="serviceemails" rows={limit} />}
				>
					<List
						allLink="/nfabusiness/serviceemails"
						pageText="Service Emails"
						addLink=""
						searchOn="/nfabusiness/serviceemails"
						searchedKeyword={keyword}
						objects={serviceemails}
						searchParams={awtdSearchParams}
						statusFilter=""
						postType="service"
					/>
				</Suspense>
			</div>
		</div>
	);
};

export default NFAServiceEmailsSearchIndex;
