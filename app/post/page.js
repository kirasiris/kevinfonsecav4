import { Suspense } from "react";
import { fetchurl } from "@/helpers/setTokenOnServer";
import { FeedSkeleton } from "@/components/global/publicskeletons";
import Header from "@/layout/header";
import List from "@/components/profile/list";
import ErrorPage from "@/layout/errorpage";
import { buildMetadata } from "@/helpers/metadata";
import { getGlobalData } from "@/helpers/globalData";

async function getPosts(params) {
	const res = await fetchurl(`/global/posts${params}`, "GET", "no-cache");
	return res;
}

export async function generateMetadata() {
	const { settings } = await getGlobalData();

	return buildMetadata({
		title: `${settings?.data?.title} - Post`,
		description: "Find out the community's members and become friends",
		favicon: settings?.data?.favicon?.location?.secure_location,
		postImage: settings.data.showcase_image?.location?.secure_location,
		imageWidth: "",
		imageHeight: "",
		videoWidth: "",
		videoHeight: "",
		card: "summary",
		robots: "",
		category: "",
		url: `/blog`,
		author: "",
		createdAt: "",
		updatedAt: "",
		locales: "",
		posType: "page",
	});
}

const PostIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-publishedAt";
	const decrypt =
		awtdSearchParams.decrypt === "true" ? "&decrypt=true" : "&decrypt=true";

	const { settings } = await getGlobalData();

	const getPostsData = getPosts(
		`?page=${page}&limit=${limit}&sort=${sort}&status=published&postType=post${decrypt}`,
	);

	const posts = getPostsData;

	return (
		<>
			{settings?.data?.maintenance === false ? (
				<>
					<Header
						title="Welcome to my Users Page"
						description="Find out the community's members and become friends"
					/>
					<section className="py-5">
						<div className="container">
							<div className="row">
								<Suspense
									key={new URLSearchParams(awtdSearchParams).toString()}
									fallback={<FeedSkeleton />}
								>
									<List
										params={params}
										objects={posts}
										searchParams={awtdSearchParams}
									/>
								</Suspense>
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

export default PostIndex;
