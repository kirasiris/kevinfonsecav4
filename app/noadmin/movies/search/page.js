import { Suspense } from "react";
import { fetchurl } from "@/helpers/setTokenOnServer";
import AdminStatusesMenu from "@/components/global/globalstatusesmenu";
import List from "@/components/noadmin/movies/list";
import { ListSkeleton } from "@/components/noadmin/skeletons";

async function getPlaylists(params) {
	const res = await fetchurl(
		`/global/playlists${params}&onairtype=movie`,
		"GET",
		"no-cache",
	);
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const AdminMoviesIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const keyword = awtdSearchParams.keyword || "";
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";
	const keywordQuery =
		keyword !== "" && keyword !== undefined ? `&keyword=${keyword}` : "";

	const movies = getPlaylists(
		`?page=${page}&limit=${limit}&sort=${sort}${keywordQuery}`,
	);

	return (
		<div className="container-fluid px-0">
			<AdminStatusesMenu
				allLink="/noadmin/movies"
				publishedLink="/noadmin/movies/published"
				draftLink="/noadmin/movies/draft"
				scheduledLink="/noadmin/movies/scheduled"
				trashedLink="/noadmin/movies/trashed"
				filledLink=""
				categoriesLink="/noadmin/movies/categories"
				categoryType="movie"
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
					fallback={<ListSkeleton section="movies" rows={limit} />}
				>
					<List
						allLink="/noadmin/movies"
						pageText="Movies"
						addLink="/noadmin/movies/create"
						searchOn="/noadmin/movies"
						searchedKeyword={keyword}
						objects={movies}
						searchParams={awtdSearchParams}
						statusFilter=""
						onairType="movie"
					/>
				</Suspense>
			</div>
		</div>
	);
};

export default AdminMoviesIndex;
