import { Suspense } from "react";
import { fetchurl, getUserOnServer } from "@/helpers/setTokenOnServer";
import AdminStatusesMenu from "@/components/global/globalstatusesmenu";
import List from "@/components/noadmin/shorturls/list";
import { ListSkeleton } from "@/components/noadmin/skeletons";
import CreateShortUrlForm from "@/forms/noadmin/shorturls/createshorturlform";

async function getShortUrls(params) {
	const res = await fetchurl(
		`/global/extras/tools/urls/regression${params}&postType=short`,
		"GET",
		"no-cache",
	);
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const AdminShortUrlsSearchIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const keyword = awtdSearchParams.keyword || "";
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";
	const keywordQuery =
		keyword !== "" && keyword !== undefined ? `&keyword=${keyword}` : "";

	const auth = await getUserOnServer();

	const shorturls = getShortUrls(
		`?page=${page}&limit=${limit}&sort=${sort}${keywordQuery}`,
	);

	return (
		<div className="container-fluid px-0">
			<AdminStatusesMenu
				allLink="/noadmin/shorturls"
				publishedLink="/noadmin/shorturls/published"
				draftLink="/noadmin/shorturls/draft"
				scheduledLink="/noadmin/shorturls/scheduled"
				trashedLink="/noadmin/shorturls/trashed"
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
			<div className="row">
				<div className="col">
					<CreateShortUrlForm auth={auth} />
				</div>
				<div className="col-lg-10">
					<div className="card rounded-0">
						<Suspense
							key={new URLSearchParams(awtdSearchParams).toString()}
							fallback={<ListSkeleton section="shorturls" rows={limit} />}
						>
							<List
								allLink="/noadmin/shorturls"
								pageText="Short Urls"
								addLink="/noadmin/shorturls/create"
								searchOn="/noadmin/shorturls"
								searchedKeyword={keyword}
								objects={shorturls}
								searchParams={awtdSearchParams}
								statusFilter=""
								postType="short"
							/>
						</Suspense>
					</div>
				</div>
			</div>
		</div>
	);
};

export default AdminShortUrlsSearchIndex;
