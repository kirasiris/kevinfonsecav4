import { Suspense } from "react";
import { notFound } from "next/navigation";
import Header from "@/layout/header";
import Sidebar from "@/layout/forum/sidebar";
import Loading from "@/app/forum/loading";
import ExportModal from "@/components/global/exportmodal";
import AuthorBox from "@/components/global/authorbox";
import ParseHtml from "@/layout/parseHtml";
import ReportModal from "@/components/global/reportmodal";
import {
	fetchurl,
	getAuthTokenOnServer,
	getUserOnServer,
} from "@/helpers/setTokenOnServer";
import Globalcontent from "@/layout/content";
import ErrorPage from "@/layout/errorpage";
import ArticleHeader from "@/components/global/articleheader";
import NewsletterForm from "@/components/global/newsletter";
import CommentBox, { CommentBoxSkeleton } from "@/components/global/commentbox";
import { buildMetadata } from "@/helpers/metadata";
import { getGlobalData } from "@/helpers/globalData";

async function getForum(params) {
	const res = await fetchurl(`/global/forums${params}`, "GET", "no-cache");
	if (!res.success) notFound();
	return res;
}

async function getComments(params) {
	const res = await fetchurl(`/global/comments${params}`, "GET", "no-cache");
	return res;
}

async function updateViews(params) {
	const res = await fetchurl(
		`/global/forums${params}/addview`,
		"PUT",
		"no-cache",
	);
	return res;
}

export async function generateMetadata({ params }) {
	const awtdParams = await params;
	const { settings } = await getGlobalData();
	const getForumsData = getForum(`/${awtdParams.id}`);
	const forum = await getForumsData;
	const forumUrl = `/forum/${forum.data._id}/${forum.data.category}/${forum.data.sub_category}/${forum.data.slug}`;

	return buildMetadata({
		title: `${settings?.data?.title} - ${forum.data.title}`,
		description: forum.data.excerpt || forum.data.text,
		favicon: settings?.data?.favicon?.location?.secure_location,
		postImage: settings.data.showcase_image?.location?.secure_location,
		imageWidth: "",
		imageHeight: "",
		videoWidth: "",
		videoHeight: "",
		card: "summary",
		robots: "",
		category: forum.data.category,
		url: forumUrl,
		author: forum.data.user.name,
		createdAt: forum.data.createdAt,
		updatedAt: forum.data.updatedAt,
		locales: "",
		posType: "forum",
	});
}

const ForumRead = async ({ params, searchParams }) => {
	const awtdParams = await params;
	const awtdSearchParams = await searchParams;
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 15;
	const sort = awtdSearchParams.sort || "-publishedAt";

	const { settings } = await getGlobalData();

	const token = await getAuthTokenOnServer();
	const auth = await getUserOnServer();

	const getForumsData = getForum(`/${awtdParams.id}`);

	const getCommentsData = getComments(
		`?resourceId=${awtdParams.id}&page=${page}&limit=${limit}&sort=${sort}&status=published&decrypt=true`,
	);

	await updateViews(`/${awtdParams.id}`);

	const forum = await getForumsData;

	const forumUrl = `/forum/${forum.data._id}/${forum.data.category}/${forum.data.sub_category}/${forum.data.slug}`;

	return (
		<>
			{settings?.data?.maintenance === false ? (
				<Suspense fallback={<Loading />}>
					<Header title={forum.data.title} />
					<section className="py-5">
						<div className="container">
							{forum.data.status === "published" ||
							awtdSearchParams.isAdmin === "true" ? (
								<div className="row">
									<Globalcontent containerClasses={`col-lg-8`}>
										<article>
											<ArticleHeader
												object={forum}
												url={`/forum/category/${forum?.data?.category}/${forum?.data?.sub_category}`}
											/>
											<section className="mb-5">
												<ParseHtml text={forum?.data?.text} />
												<NewsletterForm
													sectionClassList="text-bg-dark text-center pt-3 pb-3 mb-4"
													headingClassList=""
												/>
												<div className="float-start">
													<ExportModal
														linkToShare={forumUrl}
														object={forum?.data}
													/>
												</div>
												<div className="float-end">
													<ReportModal
														resourceId={forum?.data?._id}
														postType="forum"
														onModel="Forum"
													/>
												</div>
												<div style={{ clear: "both" }} />
												<AuthorBox author={forum?.data?.user} />
												{forum?.data?.commented ? (
													<Suspense
														fallback={
															<CommentBoxSkeleton
																auth={auth}
																heading="Comments"
																displayComposer={true}
															/>
														}
													>
														<CommentBox
															resourceId={forum?.data?._id}
															onModel="Forum"
															postType="comment"
															advancedTextEditor={false}
															token={token}
															auth={auth}
															endpoint="/global/comments"
															createEndpoint={`/global/comments/${forum?.data?._id}`}
															isRemote={false}
															comments={getCommentsData}
															onCreate={null}
															onPosted={null}
															searchParams={awtdSearchParams}
															heading="Comments"
															emptyText="No comments yet."
															pageSize={25}
															siblings={1}
															displayPagination={true}
															displayComposer={true}
															newestFirst={true}
															profileBasePath={`/profile`}
															decodeStoredEntities={true}
															className=""
														/>
													</Suspense>
												) : (
													<div className="alert alert-danger">
														Comments are closed
													</div>
												)}
											</section>
										</article>
									</Globalcontent>
									<Sidebar />
								</div>
							) : (
								<p>Not visible</p>
							)}
						</div>
					</section>
				</Suspense>
			) : (
				<ErrorPage />
			)}
		</>
	);
};

export default ForumRead;
