import { Suspense } from "react";
import { fetchurl } from "@/helpers/setTokenOnServer";
import AdminStatusesMenu from "@/components/global/globalstatusesmenu";
import List from "@/components/noadmin/quotes/list";
import { ListSkeleton } from "@/components/noadmin/skeletons";
import CreateQuoteForm from "@/forms/noadmin/quotes/createquoteform";

async function getQuotes(params) {
	const res = await fetchurl(`/global/quotes${params}`, "GET", "no-cache");
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const AdminQuotesSearchIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const keyword = awtdSearchParams.keyword || "";
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";
	const keywordQuery =
		keyword !== "" && keyword !== undefined ? `&keyword=${keyword}` : "";

	const quotes = getQuotes(
		`?page=${page}&limit=${limit}&sort=${sort}${keywordQuery}`,
	);

	return (
		<div className="container-fluid px-0">
			<AdminStatusesMenu
				allLink="/noadmin/quotes"
				publishedLink="/noadmin/quotes/published"
				draftLink="/noadmin/quotes/draft"
				scheduledLink=""
				trashedLink="/noadmin/quotes/trashed"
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
					<CreateQuoteForm />
				</div>
				<div className="col-lg-10">
					<div className="card rounded-0">
						<Suspense
							key={new URLSearchParams(awtdSearchParams).toString()}
							fallback={<ListSkeleton section="quotes" rows={limit} />}
						>
							<List
								allLink="/noadmin/quotes"
								pageText="Quotes"
								addLink="/noadmin/quotes"
								searchOn="/noadmin/quotes"
								searchedKeyword={keyword}
								objects={quotes}
								searchParams={awtdSearchParams}
								statusFilter=""
							/>
						</Suspense>
					</div>
				</div>
			</div>
		</div>
	);
};

export default AdminQuotesSearchIndex;
