import { notFound } from "next/navigation";
import {
	fetchurl,
	getAuthTokenOnServer,
	getUserOnServer,
} from "@/helpers/setTokenOnServer";
// import UpdateIssueForm from "@/forms/noadmin/backlogs/updateissueform";

async function getTask(params) {
	const res = await fetchurl(`/global/tasks${params}`, "GET", "no-cache");
	if (!res.success) notFound();
	return res;
}

const UpdateTask = async ({ params, searchParams }) => {
	const awtdParams = await params;
	const awtdSearchParams = await searchParams;
	const token = await getAuthTokenOnServer();
	const auth = await getUserOnServer();

	const task = await getTask(`/${awtdParams.id}`);

	return (
		<div className="container-fluid px-0">
			{/* <UpdateIssueForm
				token={token}
				auth={auth}
				object={task}
				searchParams={awtdSearchParams}
			/> */}
		</div>
	);
};

export default UpdateTask;
