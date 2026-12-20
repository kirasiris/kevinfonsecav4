import { Suspense } from "react";
import { notFound } from "next/navigation";
import Image from "next/image";
import Header from "@/layout/header";
import Sidebar from "@/layout/blog/sidebar";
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

async function getBlog(params) {
	const res = await fetchurl(`/global/blogs${params}`, "GET", "no-cache");
	if (!res.success) notFound();
	return res;
}

async function getComments(params) {
	const res = await fetchurl(`/global/comments${params}`, "GET", "no-cache");
	return res;
}

async function getCategories(params) {
	const res = await fetchurl(`/global/categories${params}`, "GET", "no-cache");
	return res;
}

async function getQuotes() {
	const res = await fetchurl(`/global/quotes/random`, "GET", "no-cache");
	return res;
}

export async function generateMetadata({ params }) {
	const awtdParams = await params;
	const { settings } = await getGlobalData();
	const getBlogsData = getBlog(`/${awtdParams.id}`);
	const blog = await getBlogsData;

	return buildMetadata({
		title: `${settings?.data?.title} - ${blog.data.title}`,
		description: blog.data.excerpt || blog.data.text,
		favicon: settings?.data?.favicon?.location?.secure_location,
		postImage: blog.data.files.avatar.location.secure_location,
		imageWidth: "",
		imageHeight: "",
		videoWidth: "",
		videoHeight: "",
		card: "summary",
		robots: "",
		category: blog.data.category.title,
		url: `/blog/${blog.data._id}/${blog.data.category._id}/${blog.data.category.slug}/${blog.data.slug}`,
		author: blog.data.user.name,
		createdAt: blog.data.createdAt,
		updatedAt: blog.data.updatedAt,
		locales: "",
		posType: "blog",
	});
}

const BlogRead = async ({ params, searchParams }) => {
	const awtdParams = await params;
	const awtdSearchParams = await searchParams;

	const { settings } = await getGlobalData();

	const token = await getAuthTokenOnServer();
	const auth = await getUserOnServer();

	const getBlogsData = getBlog(`/${awtdParams.id}`);

	const getCommentsData = getComments(
		`?resourceId=${awtdParams.id}&status=published&decrypt=true`,
	);

	const getCategoriesData = getCategories(`?categoryType=blog`);

	const getQuotesData = getQuotes();

	const blog = await getBlogsData;

	return (
		<>
			{settings?.data?.maintenance === false ? (
				<>
					<Header title={blog.data.title} />
					<section className="py-5">
						<div className="container">
							{blog.data.status === "published" ||
							awtdSearchParams.isAdmin === "true" ? (
								<div className="row">
									<Globalcontent
										containerClasses={`col-lg-${blog?.data?.fullWidth ? "12" : "8"}`}
									>
										<article>
											<ArticleHeader
												object={blog}
												url={`/blog/category/${blog?.data?.category?._id}/${blog?.data?.category?.slug}`}
											/>
											<figure className="mb-4">
												<Image
													className="img-fluid"
													src={
														blog?.data?.files?.avatar?.location
															?.secure_location ||
														`https://picsum.photos/1200/900?blur`
													}
													alt={`${blog?.data?.files?.avatar?.location?.filename}'s featured image`}
													width={1200}
													height={900}
													priority
												/>
											</figure>
											<section className="mb-5">
												<ParseHtml text={blog?.data?.text} />
												<NewsletterForm
													sectionClassList="text-bg-dark text-center pt-3 pb-3 mb-4"
													headingClassList=""
												/>
												<div className="float-start">
													{blog?.data?.category && (
														<ExportModal
															linkToShare={`/blog/${blog?.data?._id}/${blog?.data?.category?._id}/${blog?.data?.category.slug}/${blog?.data?.slug}`}
															object={blog?.data}
														/>
													)}
												</div>
												<div className="float-end">
													<ReportModal
														resourceId={blog?.data?._id}
														postType="blog"
														onModel="Blog"
													/>
												</div>
												<div style={{ clear: "both" }} />
												<AuthorBox author={blog?.data?.user} />
												{blog?.data?.commented ? (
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
															resourceId={blog?.data?._id}
															onModel="Blog"
															postType="comment"
															advancedTextEditor={false}
															token={token}
															auth={auth}
															endpoint="/global/comments"
															createEndpoint={`/global/comments/${blog?.data?._id}`}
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
									{blog?.data?.fullWidth !== true && (
										<Sidebar
											quotes={getQuotesData}
											categories={getCategoriesData}
										/>
									)}
								</div>
							) : (
								<p>Not visible</p>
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

export default BlogRead;
