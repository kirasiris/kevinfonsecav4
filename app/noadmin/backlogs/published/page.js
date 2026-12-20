import { Suspense } from "react";
import { fetchurl } from "@/helpers/setTokenOnServer";
import AdminStatusesMenu from "@/components/global/globalstatusesmenu";
import List from "@/components/noadmin/backlogs/list";
import { ListSkeleton } from "@/components/noadmin/skeletons";

async function getBacklogs(params) {
	const res = await fetchurl(
		`/global/backlogs${params}&status=published`,
		"GET",
		"no-cache",
	);
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const AdminBacklogsPublishedIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";

	const backlogs = getBacklogs(`?page=${page}&limit=${limit}&sort=${sort}`);

	return (
		<div className="container-fluid px-0">
			<AdminStatusesMenu
				allLink="/noadmin/backlogs"
				publishedLink="/noadmin/backlogs/published"
				draftLink="/noadmin/backlogs/draft"
				scheduledLink=""
				trashedLink="/noadmin/backlogs/trashed"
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
					fallback={<ListSkeleton section="backlogs" rows={limit} />}
				>
					<List
						allLink="/noadmin/backlogs"
						pageText="Backlogs"
						addLink="/noadmin/backlogs/create"
						searchOn="/noadmin/backlogs"
						searchedKeyword=""
						objects={backlogs}
						searchParams={awtdSearchParams}
						statusFilter="published"
					/>
				</Suspense>
			</div>
		</div>
	);
};

export default AdminBacklogsPublishedIndex;
