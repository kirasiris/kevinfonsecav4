import { Suspense } from "react";
import { notFound } from "next/navigation";
import Header from "@/layout/header";
import Globalcontent from "@/layout/content";
import ErrorPage from "@/layout/errorpage";
import AuthorBox from "@/components/global/authorbox";
import CommentArticle from "@/components/comment/article";
import CommentBox, { CommentBoxSkeleton } from "@/components/global/commentbox";
import {
	fetchurl,
	getAuthTokenOnServer,
	getUserOnServer,
} from "@/helpers/setTokenOnServer";
import { buildMetadata } from "@/helpers/metadata";
import { getGlobalData } from "@/helpers/globalData";
import {
	toExcerpt,
	toPublicComment,
	toPublicComments,
} from "@/helpers/comments";

async function getComment(params) {
	const res = await fetchurl(`/global/comments${params}`, "GET", "no-cache");
	if (!res.success) notFound();
	return res;
}

async function getReplies(params) {
	const res = await fetchurl(`/global/comments${params}`, "GET", "no-cache");
	return toPublicComments(res);
}

async function getOriginalPost(comment) {
	const resource = comment?.resourceId;
	if (!resource?._id) return null;

	if (comment.onModel === "Comment")
		return { href: `/comment/${resource._id}/${resource.slug}` };
	if (comment.onModel === "Snippet")
		return { href: `/snippet/${resource._id}/${resource.slug}` };
	if (comment.onModel !== "Blog") return null;

	const res = await fetchurl(
		`/global/blogs/${resource._id}`,
		"GET",
		"no-cache",
	);
	const blog = res?.success ? res.data : null;
	return blog?.category?._id
		? {
				href: `/blog/${blog._id}/${blog.category._id}/${blog.category.slug}/${blog.slug}`,
			}
		: null;
}

async function getParentComment(comment) {
	const parentId = comment?.parentId?._id || comment?.parentId;
	if (!parentId) return null;

	const res = await fetchurl(`/global/comments/${parentId}`, "GET", "no-cache");
	const parent = res?.success ? res.data : null;
	return parent
		? {
				href: `/comment/${parent._id}/${parent.slug}`,
				name: parent.user?.username || parent.name || "a comment",
			}
		: null;
}

export async function generateMetadata({ params }) {
	const awtdParams = await params;
	const { auth: account, settings } = await getGlobalData();
	const comment = await getComment(`/${awtdParams.id}`);
	const object = toPublicComment(comment.data);
	const author = object.user?.username || object.name || "Anonymous";

	return buildMetadata({
		title: `${settings?.data?.title} - ${object.title}`,
		description: toExcerpt(object.text),
		favicon: settings?.data?.favicon?.location?.secure_location,
		postImage: settings?.data?.showcase_image?.location?.secure_location,
		imageWidth: "",
		imageHeight: "",
		videoWidth: "",
		videoHeight: "",
		card: "summary",
		robots: "",
		category: "",
		url: `/comment/${object._id}/${object.slug}`,
		author: author,
		createdAt: object.createdAt,
		updatedAt: object.updatedAt,
		locales: "",
		posType: "article",
	});
}

const CommentRead = async ({ params, searchParams }) => {
	const awtdParams = await params;
	const awtdSearchParams = await searchParams;

	if (!/^[0-9a-fA-F]{24}$/.test(awtdParams.id)) notFound();

	const { auth: account, settings } = await getGlobalData();

	const token = await getAuthTokenOnServer();
	const auth = await getUserOnServer();

	const getRepliesData = getReplies(
		`?parentId=${awtdParams.id}&status=published&decrypt=true&sort=createdAt&limit=100`,
	);

	const comment = await getComment(`/${awtdParams.id}`);
	const object = toPublicComment(comment.data);

	const isFounder = account?.data?.role?.includes("founder");
	if (
		object.status !== "published" &&
		!(awtdSearchParams.isAdmin === "true" && isFounder)
	)
		notFound();

	const author = object.user?.username || object.name || "Anonymous";
	const resourceId = object.resourceId?._id || object.resourceId;

	return (
		<>
			{settings?.data?.maintenance === false ? (
				<>
					<Header title={object.title} description={`By ${author}`} />
					<section className="py-5">
						<div className="container">
							<div className="row">
								<Globalcontent containerClasses="col-lg-8 mx-auto">
									<CommentArticle
										object={object}
										original={getOriginalPost(object)}
										parent={getParentComment(object)}
									/>
									{object.user && <AuthorBox author={object.user} />}
									<Suspense
										fallback={
											<CommentBoxSkeleton
												auth={auth}
												heading="Replies"
												displayComposer={true}
											/>
										}
									>
										<CommentBox
											resourceId={resourceId}
											onModel={object.onModel}
											postType={object.postType}
											parentId={object._id}
											advancedTextEditor={false}
											token={token}
											auth={auth}
											endpoint="/global/comments"
											createEndpoint={`/global/comments/${resourceId}`}
											isRemote={false}
											comments={getRepliesData}
											onCreate={null}
											onPosted={null}
											searchParams={awtdSearchParams}
											heading="Replies"
											emptyText="No replies yet. Be the first to reply."
											pageSize={25}
											siblings={1}
											displayPagination={true}
											displayComposer={true}
											newestFirst={false}
											profileBasePath={`/profile`}
											decodeStoredEntities={true}
											className=""
										/>
									</Suspense>
								</Globalcontent>
							</div>
						</div>
					</section>
				</>
			) : (
				<ErrorPage />
			)}
		</>
	);
};

export default CommentRead;
