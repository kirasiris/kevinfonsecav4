import { Suspense } from "react";
import { fetchurl } from "@/helpers/setTokenOnServer";
import AdminStatusesMenu from "@/components/global/globalstatusesmenu";
import List from "@/components/noadmin/themes/list";
import { ListSkeleton } from "@/components/noadmin/skeletons";

async function getThemes(params) {
	const res = await fetchurl(
		`/global/themes${params}&postType=theme&status=scheduled`,
		"GET",
		"no-cache",
	);
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const AdminThemesScheduledIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";

	const themes = getThemes(`?page=${page}&limit=${limit}&sort=${sort}`);

	return (
		<div className="container-fluid px-0">
			<AdminStatusesMenu
				allLink="/noadmin/themes"
				publishedLink="/noadmin/themes/published"
				draftLink="/noadmin/themes/draft"
				scheduledLink="/noadmin/themes/scheduled"
				trashedLink="/noadmin/themes/trashed"
				filledLink=""
				categoriesLink="/noadmin/themes/categories"
				categoryType="theme"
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
					fallback={<ListSkeleton section="themes" rows={limit} />}
				>
					<List
						allLink="/noadmin/themes"
						pageText="Themes"
						addLink="/noadmin/themes/create"
						searchOn="/noadmin/themes"
						searchedKeyword=""
						objects={themes}
						searchParams={awtdSearchParams}
						statusFilter="scheduled"
						postType="theme"
					/>
				</Suspense>
			</div>
		</div>
	);
};

export default AdminThemesScheduledIndex;
