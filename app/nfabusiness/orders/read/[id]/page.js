import { notFound } from "next/navigation";
import { fetchurl } from "@/helpers/setTokenOnServer";
import Detail from "@/components/nfabusiness/orders/detail";

async function getOrder(id) {
	const res = await fetchurl(`/noadmin/stripe/orders/${id}`, "GET", "no-cache");
	if (!res.success) notFound();
	return res;
}

const NFAOrderRead = async ({ params }) => {
	const awtdParams = await params;

	const order = await getOrder(awtdParams.id);

	return (
		<div className="container-fluid px-0">
			<Detail object={order.data} />
		</div>
	);
};

export default NFAOrderRead;
