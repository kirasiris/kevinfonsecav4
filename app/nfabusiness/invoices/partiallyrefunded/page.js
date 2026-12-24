import { Suspense } from "react";
import { fetchurl } from "@/helpers/setTokenOnServer";
import InvoicesTabs from "@/components/nfabusiness/invoices/tabs";
import List from "@/components/nfabusiness/invoices/list";
import { ListSkeleton } from "@/components/nfabusiness/skeletons";

async function getInvoices(params) {
	const res = await fetchurl(
		`/noadmin/stripe/invoices${params}&status=partially_refunded`,
		"GET",
		"no-cache",
	);
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const NFAInvoicesPartiallyRefundedIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-issuedAt";

	const invoices = getInvoices(`?page=${page}&limit=${limit}&sort=${sort}`);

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
						pageText="Partly refunded invoices"
						searchOn="/nfabusiness/invoices"
						searchedKeyword=""
						objects={invoices}
						searchParams={awtdSearchParams}
						statusFilter="partially_refunded"
					/>
				</Suspense>
			</div>
		</div>
	);
};

export default NFAInvoicesPartiallyRefundedIndex;
