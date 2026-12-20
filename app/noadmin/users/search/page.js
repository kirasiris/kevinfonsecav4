import { Suspense } from "react";
import { fetchurl } from "@/helpers/setTokenOnServer";
import AdminStatusesMenu from "@/components/global/globalstatusesmenu";
import List from "@/components/noadmin/users/list";
import { ListSkeleton } from "@/components/noadmin/skeletons";

async function getUsers(params) {
	const res = await fetchurl(`/global/users${params}`, "GET", "no-cache");

	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const AdminUsersSearchIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const keyword = awtdSearchParams.keyword || "";
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";
	const keywordQuery =
		keyword !== "" && keyword !== undefined ? `&keyword=${keyword}` : "";

	const users = getUsers(
		`?page=${page}&limit=${limit}&sort=${sort}${keywordQuery}`,
	);

	return (
		<div className="container-fluid px-0">
			<AdminStatusesMenu
				allLink="/noadmin/users"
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
					fallback={<ListSkeleton section="users" rows={limit} />}
				>
					<List
						allLink="/noadmin/users"
						pageText="Users"
						addLink="/noadmin/users/create"
						searchOn="/noadmin/users"
						searchedKeyword={keyword}
						objects={users}
						searchParams={awtdSearchParams}
					/>
				</Suspense>
			</div>
		</div>
	);
};

export default AdminUsersSearchIndex;
