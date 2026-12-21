import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { fetchurl } from "@/helpers/setTokenOnServer";
import Header from "@/layout/header";
import ParseHtml from "@/layout/parseHtml";
import ErrorPage from "@/layout/errorpage";
import Board from "@/components/backlog/board";
import { BoardSkeleton } from "@/components/backlog/skeletons";
import {
	ISSUES_PER_PAGE,
	ISSUE_COLUMNS,
	issueColumnQuery,
	userDirectoryQuery,
} from "@/helpers/issueboard";
import { buildMetadata } from "@/helpers/metadata";
import { getGlobalData } from "@/helpers/globalData";

const MAX_ISSUES_PER_COLUMN = 100;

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

const plainText = (html = "") =>
	String(html)
		.replace(/<[^>]*>/g, " ")
		.replace(/\s+/g, " ")
		.trim();

const keywordOf = (value) => (typeof value === "string" ? value.trim() : "");

const showOf = (value) => {
	const size = Number(value);
	if (!Number.isFinite(size)) return ISSUES_PER_PAGE;
	return Math.min(Math.max(size, ISSUES_PER_PAGE), MAX_ISSUES_PER_COLUMN);
};

export async function generateMetadata({ params }) {
	const awtdParams = await params;
	const { settings } = await getGlobalData();
	const backlog = await getBacklog(`/${awtdParams.id}`);

	return buildMetadata({
		title: `${settings?.data?.title} - ${backlog?.data?.title}`,
		description: plainText(backlog?.data?.text).slice(0, 160),
		favicon: settings?.data?.favicon?.location?.secure_location,
		postImage: settings.data.showcase_image?.location?.secure_location,
		imageWidth: "",
		imageHeight: "",
		videoWidth: "",
		videoHeight: "",
		card: "summary",
		robots: "",
		category: "",
		url: `/backlog/${backlog?.data?._id}`,
		author: backlog?.data?.user?.name,
		createdAt: backlog?.data?.createdAt,
		updatedAt: backlog?.data?.updatedAt,
		locales: "",
		posType: "backlog",
	});
}

const BacklogIssues = async ({ backlogId, keyword, show }) => {
	const [users, ...pages] = await Promise.all([
		getUsers(userDirectoryQuery()),
		...ISSUE_COLUMNS.map((column) =>
			getIssues(
				issueColumnQuery({
					backlogId,
					column: column.id,
					view: "published",
					keyword,
					limit: show,
				}),
			),
		),
	]);

	const columns = ISSUE_COLUMNS.map((column, index) => {
		const items = Array.isArray(pages[index]?.data) ? pages[index].data : [];
		const countAll = Number(pages[index]?.countAll);

		return {
			...column,
			items,
			total: Number.isFinite(countAll)
				? Math.max(countAll, items.length)
				: items.length,
		};
	});

	const loaded = columns.reduce((sum, column) => sum + column.items.length, 0);
	const total = columns.reduce((sum, column) => sum + column.total, 0);

	return (
		<div className="card-body p-2">
			<p className="small mb-2">
				{total === 0
					? keyword
						? `No issues match "${keyword}"`
						: "This backlog has no published issues yet"
					: `Showing ${loaded} of ${total} issue${total === 1 ? "" : "s"}`}
			</p>
			<Board
				columns={columns}
				users={Array.isArray(users?.data) ? users.data : []}
				keyword={keyword}
			/>
			{loaded < total && (
				<div className="d-flex justify-content-center pt-2">
					<Link
						href={{
							pathname: `/backlog/${backlogId}`,
							query: {
								...(keyword ? { keyword } : {}),
								show: Math.min(show + ISSUES_PER_PAGE, MAX_ISSUES_PER_COLUMN),
							},
						}}
						className="btn btn-sm btn-outline-secondary"
						scroll={false}
					>
						Show&nbsp;more
					</Link>
				</div>
			)}
		</div>
	);
};

const ReadBacklog = async ({ params, searchParams }) => {
	const awtdParams = await params;
	const awtdSearchParams = await searchParams;

	const { settings } = await getGlobalData();

	const keyword = keywordOf(awtdSearchParams.keyword);
	const show = showOf(awtdSearchParams.show);

	const backlog = await getBacklog(`/${awtdParams.id}`);

	return (
		<>
			{settings?.data?.maintenance === false ? (
				<>
					<Header
						title={backlog?.data?.title || "Untitled"}
						description="Everything that is planned, in progress and already shipped"
					/>
					<section className="py-5">
						<div className="container-fluid px-3 px-lg-4">
							{backlog?.data?.status === "published" ? (
								<>
									<div className="card rounded-0 mb-1">
										<div className="card-body">
											<ParseHtml text={backlog?.data?.text} />
										</div>
									</div>
									<div className="card rounded-0">
										<form
											method="get"
											className="card-header d-flex flex-wrap align-items-center gap-2"
										>
											<label
												htmlFor="keyword"
												className="form-label mb-0 small"
											>
												Filter&nbsp;by&nbsp;title
											</label>
											<div
												className="flex-grow-1"
												style={{ maxWidth: "20rem" }}
											>
												<input
													id="keyword"
													name="keyword"
													type="search"
													className="form-control form-control-sm"
													defaultValue={keyword}
													placeholder="Enter search term..."
												/>
											</div>
											<button type="submit" className="btn btn-sm btn-dark">
												Filter
											</button>
											{keyword !== "" && (
												<Link
													href={`/backlog/${awtdParams.id}`}
													className="btn btn-sm btn-link"
												>
													Clear
												</Link>
											)}
										</form>
										<Suspense
											key={`${keyword}-${show}`}
											fallback={<BoardSkeleton />}
										>
											<BacklogIssues
												backlogId={backlog?.data?._id}
												keyword={keyword}
												show={show}
											/>
										</Suspense>
									</div>
								</>
							) : (
								<div className="alert alert-warning mb-0" role="alert">
									This&nbsp;backlog&nbsp;is&nbsp;not&nbsp;public&nbsp;yet
								</div>
							)}
						</div>
					</section>
				</>
			) : (
				<ErrorPage />
			)}
		</>
	);
};

export default ReadBacklog;
