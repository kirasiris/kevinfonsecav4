import { Suspense } from "react";
import { fetchurl } from "@/helpers/setTokenOnServer";
import InvoicesTabs from "@/components/nfabusiness/invoices/tabs";
import List from "@/components/nfabusiness/invoices/list";
import { ListSkeleton } from "@/components/nfabusiness/skeletons";

async function getInvoices(params) {
	const res = await fetchurl(
		`/noadmin/stripe/invoices${params}`,
		"GET",
		"no-cache",
	);
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const NFAInvoicesSearchIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const keyword = awtdSearchParams.keyword || "";
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-issuedAt";
	const keywordQuery =
		keyword !== "" && keyword !== undefined ? `&keyword=${keyword}` : "";

	const invoices = getInvoices(
		`?page=${page}&limit=${limit}&sort=${sort}${keywordQuery}`,
	);

	return (
		<div className="container-fluid px-0">
			<InvoicesTabs />
			<div className="card rounded-0">
				<Suspense
					key={new URLSearchParams(awtdSearchParams).toString()}
					fallback={<ListSkeleton section="invoices" rows={limit} />}
				>
					<List
						allLink="/nfabusiness/invoices"
						pageText="Invoices"
						searchOn="/nfabusiness/invoices"
						searchedKeyword={keyword}
						objects={invoices}
						searchParams={awtdSearchParams}
						statusFilter=""
					/>
				</Suspense>
			</div>
		</div>
	);
};

export default NFAInvoicesSearchIndex;
