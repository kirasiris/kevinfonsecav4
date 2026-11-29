import { fetchurl } from "@/helpers/setTokenOnServer";
import AdminStatusesMenu from "@/components/global/globalstatusesmenu";
import List from "@/components/noadmin/newsletteremails/list";

async function getNewsletterEmails(params) {
	const res = await fetchurl(
		`/global/contactemails${params}&postType=newsletter`,
		"GET",
		"no-cache",
	);
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const AdminNewsletterEmailsSearchIndex = async ({ params, searchParams }) => {
	const awtdParams = await params;
	const awtdSearchParams = await searchParams;
	const keyword = awtdSearchParams.keyword || "";
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";
	const keywordQuery =
		keyword !== "" && keyword !== undefined ? `&keyword=${keyword}` : "";

	const newsletteremails = await getNewsletterEmails(
		`?page=${page}&limit=${limit}&sort=${sort}${keywordQuery}`,
	);

	return (
		<div className="container-fluid px-0">
			<AdminStatusesMenu
				allLink="/noadmin/newsletteremails"
				publishedLink="/noadmin/newsletteremails/published"
				draftLink="/noadmin/newsletteremails/draft"
				scheduledLink=""
				trashedLink="/noadmin/newsletteremails/trashed"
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
					allLink="/noadmin/newsletteremails"
					pageText="Newsletter Emails"
					addLink="/noadmin/newsletteremails/create"
					searchOn="/noadmin/newsletteremails"
					searchedKeyword={keyword}
					objects={newsletteremails}
					searchParams={awtdSearchParams}
					statusFilter=""
					postType="newsletter"
				/>
			</div>
		</div>
	);
};

export default AdminNewsletterEmailsSearchIndex;
