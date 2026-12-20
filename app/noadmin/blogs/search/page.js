import { Suspense } from "react";
import { fetchurl } from "@/helpers/setTokenOnServer";
import AdminStatusesMenu from "@/components/global/globalstatusesmenu";
import List from "@/components/noadmin/blogs/list";
import { ListSkeleton } from "@/components/noadmin/skeletons";

async function getBlogs(params) {
	const res = await fetchurl(
		`/global/blogs${params}&postType=blog`,
		"GET",
		"no-cache",
	);
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const AdminBlogsSearchIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const keyword = awtdSearchParams.keyword || "";
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";
	const keywordQuery =
		keyword !== "" && keyword !== undefined ? `&keyword=${keyword}` : "";

	const blogs = getBlogs(
		`?page=${page}&limit=${limit}&sort=${sort}${keywordQuery}`,
	);

	return (
		<div className="container-fluid px-0">
			<AdminStatusesMenu
				allLink="/noadmin/blogs"
				publishedLink="/noadmin/blogs/published"
				draftLink="/noadmin/blogs/draft"
				scheduledLink="/noadmin/blogs/scheduled"
				trashedLink="/noadmin/blogs/trashed"
				filledLink=""
				categoriesLink="/noadmin/blogs/categories"
				categoryType="blog"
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
					fallback={<ListSkeleton section="blogs" rows={limit} />}
				>
					<List
						allLink="/noadmin/blogs"
						pageText="Blogs"
						addLink="/noadmin/blogs/create"
						searchOn="/noadmin/blogs"
						searchedKeyword={keyword}
						objects={blogs}
						searchParams={awtdSearchParams}
						statusFilter=""
						postType="blog"
					/>
				</Suspense>
			</div>
		</div>
	);
};

export default AdminBlogsSearchIndex;
