import { Suspense } from "react";
import { fetchurl } from "@/helpers/setTokenOnServer";
import AdminStatusesMenu from "@/components/global/globalstatusesmenu";
import List from "@/components/noadmin/settings/list";
import { ListSkeleton } from "@/components/noadmin/skeletons";

async function getSettings(params) {
	const res = await fetchurl(`/global/settings${params}`, "GET", "no-cache");
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const AdminSettingsIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";

	const settings = getSettings(`?page=${page}&limit=${limit}&sort=${sort}`);

	return (
		<div className="container-fluid px-0">
			<AdminStatusesMenu
				allLink="/noadmin/settings"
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
					fallback={<ListSkeleton section="settings" rows={limit} />}
				>
					<List
						allLink="/noadmin/settings"
						pageText="Settings"
						addLink="/noadmin/settings/create"
						searchOn="/noadmin/settings"
						searchedKeyword=""
						objects={settings}
						searchParams={awtdSearchParams}
						statusFilter=""
					/>
				</Suspense>
			</div>
		</div>
	);
};

export default AdminSettingsIndex;
