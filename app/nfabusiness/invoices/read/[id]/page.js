import { notFound } from "next/navigation";
import { fetchurl } from "@/helpers/setTokenOnServer";
import Detail from "@/components/nfabusiness/invoices/detail";

async function getInvoice(id) {
	const res = await fetchurl(
		`/noadmin/stripe/invoices/${id}`,
		"GET",
		"no-cache",
	);
	if (!res.success) notFound();
	return res;
}

const NFAInvoiceRead = async ({ params }) => {
	const awtdParams = await params;

	const invoice = await getInvoice(awtdParams.id);

	return (
		<div className="container-fluid px-0">
			<Detail object={invoice.data} />
		</div>
	);
};

export default NFAInvoiceRead;
