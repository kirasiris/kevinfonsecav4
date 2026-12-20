import { Suspense } from "react";
import { fetchurl } from "@/helpers/setTokenOnServer";
import AdminStatusesMenu from "@/components/global/globalstatusesmenu";
import List from "@/components/noadmin/animes/list";
import { ListSkeleton } from "@/components/noadmin/skeletons";

async function getPlaylists(params) {
	const res = await fetchurl(
		`/global/playlists${params}&onairtype=anime&status=scheduled`,
		"GET",
		"no-cache",
	);
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const AdminAnimesScheduledIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";

	const animes = getPlaylists(`?page=${page}&limit=${limit}&sort=${sort}`);

	return (
		<div className="container-fluid px-0">
			<AdminStatusesMenu
				allLink="/noadmin/animes"
				publishedLink="/noadmin/animes/published"
				draftLink="/noadmin/animes/draft"
				scheduledLink="/noadmin/animes/scheduled"
				trashedLink="/noadmin/animes/trashed"
				filledLink=""
				categoriesLink="/noadmin/animes/categories"
				categoryType="anime"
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
					fallback={<ListSkeleton section="animes" rows={limit} />}
				>
					<List
						allLink="/noadmin/animes"
						pageText="Animes"
						addLink="/noadmin/animes/create"
						searchOn="/noadmin/animes"
						searchedKeyword=""
						objects={animes}
						searchParams={awtdSearchParams}
						statusFilter="scheduled"
						onairType="anime"
					/>
				</Suspense>
			</div>
		</div>
	);
};

export default AdminAnimesScheduledIndex;
