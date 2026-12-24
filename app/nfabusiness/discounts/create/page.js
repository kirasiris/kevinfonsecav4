import {
	getAuthTokenOnServer,
	getUserOnServer,
} from "@/helpers/setTokenOnServer";
import CreateDiscountForm from "@/forms/nfabusiness/discounts/creatediscountform";

const CreateDiscount = async ({ params, searchParams }) => {
	const token = await getAuthTokenOnServer();
	const auth = await getUserOnServer();

	return (
		<div className="container-fluid px-0">
			<CreateDiscountForm token={token} auth={auth} />
		</div>
	);
};

export default CreateDiscount;
