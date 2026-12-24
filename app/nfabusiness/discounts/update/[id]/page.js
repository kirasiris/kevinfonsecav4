import { notFound } from "next/navigation";
import {
	fetchurl,
	getAuthTokenOnServer,
	getUserOnServer,
} from "@/helpers/setTokenOnServer";
import UpdateDiscountForm from "@/forms/nfabusiness/discounts/updatediscountform";

async function getDiscount(params) {
	const res = await fetchurl(
		`/noadmin/stripe/discounts${params}`,
		"GET",
		"no-cache",
	);
	if (!res.success) notFound();
	return res;
}

const UpdateDiscount = async ({ params, searchParams }) => {
	const awtdParams = await params;
	const token = await getAuthTokenOnServer();
	const auth = await getUserOnServer();

	const discount = await getDiscount(`/${awtdParams.id}`);

	return (
		<div className="container-fluid px-0">
			<UpdateDiscountForm token={token} auth={auth} object={discount} />
		</div>
	);
};

export default UpdateDiscount;
