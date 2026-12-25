import { fetchurl } from "@/helpers/setTokenOnServer";
import Header from "@/layout/header";
import List from "@/components/comment/list";
import ErrorPage from "@/layout/errorpage";
import { buildMetadata } from "@/helpers/metadata";
import { getGlobalData } from "@/helpers/globalData";
import { toPublicComments } from "@/helpers/comments";

async function getComments(params) {
	const res = await fetchurl(
		`/global/comments${params}&decrypt=true`,
		"GET",
		"no-cache",
	);
	return toPublicComments(res);
}

export async function generateMetadata() {
	const { settings } = await getGlobalData();

	return buildMetadata({
		title: `${settings?.data?.title} - Comments`,
		description: "See what everyone is commenting!",
		favicon: settings?.data?.favicon?.location?.secure_location,
		postImage: settings.data.showcase_image?.location?.secure_location,
		imageWidth: "",
		imageHeight: "",
		videoWidth: "",
		videoHeight: "",
		card: "summary",
		robots: "",
		category: "",
		url: `comment`,
		author: "",
		createdAt: "",
		updatedAt: "",
		locales: "",
		posType: "page",
	});
}

const CommentIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-publishedAt";

	const { settings } = await getGlobalData();

	const getCommentsData = getComments(
		`?page=${page}&limit=${limit}&sort=${sort}&postType=comment&status=published`,
	);

	return (
		<>
			{settings?.data?.maintenance === false ? (
				<>
					<Header
						title="Welcome to my comments"
						description="See what everyone is commenting!"
					/>
					<List objects={getCommentsData} searchParams={awtdSearchParams} />
				</>
			) : (
				<ErrorPage />
			)}
		</>
	);
};
export default CommentIndex;
