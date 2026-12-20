import { Suspense } from "react";
import { notFound } from "next/navigation";
import { IssueBoardSkeleton } from "@/components/noadmin/backlogs/skeletons";
import { fetchurl } from "@/helpers/setTokenOnServer";
import ParseHtml from "@/layout/parseHtml";
import IssuesManager from "@/components/noadmin/backlogs/issuesmanager";
import {
	ISSUE_COLUMNS,
	issueColumnQuery,
	userDirectoryQuery,
	viewOf,
} from "@/helpers/issueboard";

async function getBacklog(params) {
	const res = await fetchurl(`/global/backlogs${params}`, "GET", "no-cache");
	if (!res.success) notFound();
	return res;
}

async function getIssues(params) {
	const res = await fetchurl(`/global/issues${params}`, "GET", "no-cache");
	return res instanceof Error ? { success: false, message: res.message } : res;
}

async function getUsers(params) {
	const res = await fetchurl(`/global/users${params}`, "GET", "no-cache");
	return res instanceof Error ? { success: false, message: res.message } : res;
}

const ReadBacklog = async ({ params, searchParams }) => {
	const awtdParams = await params;
	const awtdSearchParams = await searchParams;

	const view = viewOf(awtdSearchParams.status);
	const keyword =
		typeof awtdSearchParams.keyword === "string"
			? awtdSearchParams.keyword.trim()
			: "";

	const backlog = await getBacklog(`/${awtdParams.id}`);
	const users = getUsers(userDirectoryQuery());
	const issues = Object.fromEntries(
		ISSUE_COLUMNS.map((column) => [
			column.id,
			getIssues(
				issueColumnQuery({
					backlogId: backlog?.data?._id,
					column: column.id,
					view,
					keyword,
				}),
			),
		]),
	);

	return (
		<div className="container-fluid px-0">
			<div className="row">
				<div className="col-lg-12">
					<div className="card rounded-0 mb-1">
						<div className="card-header">
							{backlog?.data?.title || "Untitled"}
						</div>
						<div className="card-body">
							<ParseHtml text={backlog?.data?.text} />
						</div>
					</div>
					<Suspense
						key={new URLSearchParams(awtdSearchParams).toString()}
						fallback={<IssueBoardSkeleton />}
					>
						<IssuesManager
							object={backlog?.data}
							objects={issues}
							users={users}
							searchParams={awtdSearchParams}
						/>
					</Suspense>
				</div>
			</div>
		</div>
	);
};

export default ReadBacklog;
