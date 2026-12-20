import { Suspense } from "react";
import { fetchurl } from "@/helpers/setTokenOnServer";
import AdminStatusesMenu from "@/components/global/globalstatusesmenu";
import List from "@/components/noadmin/changelogs/list";
import { ListSkeleton } from "@/components/noadmin/skeletons";

async function getChangelogs(params) {
	const res = await fetchurl(`/global/changelogs${params}`, "GET", "no-cache");

	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const AdminChangelogsSearchIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const keyword = awtdSearchParams.keyword || "";
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";
	const keywordQuery =
		keyword !== "" && keyword !== undefined ? `&keyword=${keyword}` : "";

	const changelogs = getChangelogs(
		`?page=${page}&limit=${limit}&sort=${sort}${keywordQuery}`,
	);

	return (
		<div className="container-fluid px-0">
			<AdminStatusesMenu
				allLink="/noadmin/changelogs"
				publishedLink="/noadmin/changelogs/published"
				draftLink="/noadmin/changelogs/draft"
				scheduledLink=""
				trashedLink="/noadmin/changelogs/trashed"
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
					fallback={<ListSkeleton section="changelogs" rows={limit} />}
				>
					<List
						allLink="/noadmin/changelogs"
						pageText="Changelogs"
						addLink="/noadmin/changelogs"
						searchOn="/noadmin/changelogs"
						searchedKeyword={keyword}
						objects={changelogs}
						searchParams={awtdSearchParams}
						statusFilter=""
					/>
				</Suspense>
			</div>
		</div>
	);
};

export default AdminChangelogsSearchIndex;
