import { notFound } from "next/navigation";
import { fetchurl } from "@/helpers/setTokenOnServer";
import Detail from "@/components/nfabusiness/cards/detail";

async function getCards(id) {
	const res = await fetchurl(
		`/noadmin/stripe/paymentmethods/${id}`,
		"GET",
		"no-cache",
	);
	if (!res.success) notFound();
	return res;
}

const NFACardsRead = async ({ params }) => {
	const awtdParams = await params;

	const cards = await getCards(awtdParams.id);

	return (
		<div className="container-fluid px-0">
			<Detail object={cards} holder={cards.user} />
		</div>
	);
};

export default NFACardsRead;
