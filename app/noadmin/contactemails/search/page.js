import { Suspense } from "react";
import { fetchurl } from "@/helpers/setTokenOnServer";
import AdminStatusesMenu from "@/components/global/globalstatusesmenu";
import List from "@/components/noadmin/contactemails/list";
import { ListSkeleton } from "@/components/noadmin/skeletons";

async function getContactEmails(params) {
	const res = await fetchurl(
		`/global/contactemails${params}&postType=contact`,
		"GET",
		"no-cache",
	);
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const AdminContactEmailsSearchIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const keyword = awtdSearchParams.keyword || "";
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";
	const keywordQuery =
		keyword !== "" && keyword !== undefined ? `&keyword=${keyword}` : "";

	const contactemails = getContactEmails(
		`?page=${page}&limit=${limit}&sort=${sort}${keywordQuery}`,
	);

	return (
		<div className="container-fluid px-0">
			<AdminStatusesMenu
				allLink="/noadmin/contactemails"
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
					fallback={<ListSkeleton section="contactemails" rows={limit} />}
				>
					<List
						allLink="/noadmin/contactemails"
						pageText="Contact Emails"
						addLink=""
						searchOn="/noadmin/contactemails"
						searchedKeyword={keyword}
						objects={contactemails}
						searchParams={awtdSearchParams}
						statusFilter=""
						postType="contact"
					/>
				</Suspense>
			</div>
		</div>
	);
};

export default AdminContactEmailsSearchIndex;
