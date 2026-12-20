import { Suspense } from "react";
import { fetchurl } from "@/helpers/setTokenOnServer";
import AdminStatusesMenu from "@/components/global/globalstatusesmenu";
import List from "@/components/noadmin/cdalbums/list";
import { ListSkeleton } from "@/components/noadmin/skeletons";

async function getPlaylists(params) {
	const res = await fetchurl(
		`/global/playlists${params}&onairtype=cd-album`,
		"GET",
		"no-cache",
	);
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const AdminCDAlbumsSearchIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const keyword = awtdSearchParams.keyword || "";
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";
	const keywordQuery =
		keyword !== "" && keyword !== undefined ? `&keyword=${keyword}` : "";

	const cdalbums = getPlaylists(
		`?page=${page}&limit=${limit}&sort=${sort}${keywordQuery}`,
	);

	return (
		<div className="container-fluid px-0">
			<AdminStatusesMenu
				allLink="/noadmin/cdalbums"
				publishedLink="/noadmin/cdalbums/published"
				draftLink="/noadmin/cdalbums/draft"
				scheduledLink="/noadmin/cdalbums/scheduled"
				trashedLink="/noadmin/cdalbums/trashed"
				filledLink=""
				categoriesLink="/noadmin/cdalbums/categories"
				categoryType="album"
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
					fallback={<ListSkeleton section="cdalbums" rows={limit} />}
				>
					<List
						allLink="/noadmin/cdalbums"
						pageText="CD Albums"
						addLink="/noadmin/cdalbums/create"
						searchOn="/noadmin/cdalbums"
						searchedKeyword={keyword}
						objects={cdalbums}
						searchParams={awtdSearchParams}
						statusFilter=""
						onairType="cd-album"
					/>
				</Suspense>
			</div>
		</div>
	);
};

export default AdminCDAlbumsSearchIndex;
