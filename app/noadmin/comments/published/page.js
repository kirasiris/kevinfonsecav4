import { Suspense } from "react";
import { fetchurl } from "@/helpers/setTokenOnServer";
import AdminStatusesMenu from "@/components/global/globalstatusesmenu";
import List from "@/components/noadmin/comments/list";
import { ListSkeleton } from "@/components/noadmin/skeletons";

async function getComments(params) {
	const res = await fetchurl(
		`/global/comments${params}&status=published&postType=comment`,
		"GET",
		"no-cache",
	);
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const AdminCommentsPublishedIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";

	const comments = getComments(`?page=${page}&limit=${limit}&sort=${sort}`);

	return (
		<div className="container-fluid px-0">
			<AdminStatusesMenu
				allLink="/noadmin/comments"
				publishedLink="/noadmin/comments/published"
				draftLink="/noadmin/comments/draft"
				scheduledLink=""
				trashedLink="/noadmin/comments/trashed"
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
					fallback={<ListSkeleton section="comments" rows={limit} />}
				>
					<List
						allLink="/noadmin/comments"
						pageText="Comments"
						addLink=""
						searchOn="/noadmin/comments"
						searchedKeyword=""
						objects={comments}
						searchParams={awtdSearchParams}
						statusFilter="published"
						postType="comment"
					/>
				</Suspense>
			</div>
		</div>
	);
};

export default AdminCommentsPublishedIndex;
