import { fetchurl } from "@/helpers/setTokenOnServer";
import AdminStatusesMenu from "@/components/noadmin/adminstatusesmenu";
import List from "@/components/noadmin/changelogs/list";

async function getChangelogs(params) {
	const res = await fetchurl(`/global/changelogs${params}`, "GET", "no-cache");

	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const AdminChangelogsTrashed = async ({ searchParams }) => {
	const awtdSearchParams = await searchParams;
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";

	const changelogs = await getChangelogs(
		`?page=${page}&limit=${limit}&sort=${sort}&status=trash`,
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
				<List
					allLink="/noadmin/changelogs"
					pageText="Changelogs"
					addLink="/noadmin/changelogs/create"
					searchOn="/noadmin/changelogs"
					searchedKeyword=""
					objects={changelogs}
					searchParams={awtdSearchParams}
					statusFilter="trash"
				/>
			</div>
		</div>
	);
};

export default AdminChangelogsTrashed;
