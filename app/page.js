import Header from "@/layout/header";
import LatestBlogs from "@/components/blog/latest";
import LatestThemes from "@/components/theme/latest";
import NewsletterForm from "@/components/global/newsletter";
import ErrorPage from "@/layout/errorpage";
import { fetchurl } from "@/helpers/setTokenOnServer";
import { buildMetadata } from "@/helpers/metadata";
import { getGlobalData } from "@/helpers/globalData";

async function getBlogs(params) {
	const res = await fetchurl(`/global/blogs${params}`, "GET", "no-cache");
	return res;
}

async function getThemes(params) {
	const res = await fetchurl(`/global/themes${params}`, "GET", "no-cache");
	return res;
}

export async function generateMetadata() {
	const { settings } = await getGlobalData();

	return buildMetadata({
		title: settings?.data?.title,
		description: settings?.data?.text,
		favicon: settings?.data?.favicon?.location?.secure_location,
		postImage: settings.data.showcase_image?.location?.secure_location,
		imageWidth: "800",
		imageHeight: "450",
		videoWidth: "",
		videoHeight: "",
		card: "summary",
		robots: "",
		category: "",
		url: "/",
		author: settings?.data?.author,
		createdAt: settings?.data?.createdAt,
		updatedAt: settings?.data?.updatedAt,
		locales: "",
		posType: "website",
	});
}

const HomeIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 6;
	const sort = awtdSearchParams.sort || "-publishedAt";

	const { settings } = await getGlobalData();

	const getBlogsData = getBlogs(
		`?page=${page}&limit=${limit}&sort=${sort}&postType=blog&status=published`,
	);

	const getThemesData = getThemes(
		`?page=${page}&limit=${limit}&sort=${sort}&postType=theme&status=published`,
	);

	return settings.data?.maintenance === false ? (
		<>
			<Header
				title={settings?.data?.title}
				description={settings?.data?.text}
				headerClasses="d-flex flex-column vh-100 vw-100"
				headerContainerClasses="m-auto"
				headerStyle={{
					backgroundAttachment: "fixed !important",
					backgroundRepeat: "no-repeat",
					backgroundSize: "cover !important",
					backgroundPosition: "50% 50%",
					background: `linear-gradient(to bottom, rgba(0,0,0,0.7) 0%,rgba(0,0,0,0.7) 100%), url(${
						settings?.data?.showcase_image?.location?.secure_location ||
						`https://befreebucket-for-outputs.s3.amazonaws.com/2023/02/map-image.png`
					}) no-repeat center center`,
				}}
			/>
			<NewsletterForm
				sectionClassList="border-bottom py-5"
				headingClassList="my-5"
			/>
			<LatestBlogs objects={getBlogsData} limit={limit} />
			<LatestThemes objects={getThemesData} limit={limit} />
		</>
	) : (
		<ErrorPage />
	);
};

export default HomeIndex;
