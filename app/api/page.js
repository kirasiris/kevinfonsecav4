import Header from "@/layout/header";
import ErrorPage from "@/layout/errorpage";
// import { fetchurl } from "@/helpers/setTokenOnServer";
import { buildMetadata } from "@/helpers/metadata";
import { getGlobalData } from "@/helpers/globalData";

export async function generateMetadata() {
	const { settings } = await getGlobalData();

	return buildMetadata({
		title: `${settings?.data?.title} - API`,
		description: `Learn how to programatically communicate with my DB!`,
		favicon: settings?.data?.favicon?.location?.secure_location,
		postImage: settings?.data?.showcase_image?.location?.secure_location,
		imageWidth: "800",
		imageHeight: "450",
		videoWidth: "",
		videoHeight: "",
		card: "summary",
		robots: "",
		category: "",
		url: "/api",
		author: settings.data.author,
		createdAt: settings.data.createdAt,
		updatedAt: settings.data.updatedAt,
		locales: "",
		posType: "page",
	});
}

const APIIndex = async ({ params, searchParams }) => {
	// const page = awtdSearchParams.page || 1;
	// const limit = awtdSearchParams.limit || 10;
	// const sort = awtdSearchParams.sort || "-createdAt";
	// const decrypt = awtdSearchParams.decrypt === "true" ? "&decrypt=true" : "";

	const { settings } = await getGlobalData();

	return (
		<>
			{settings.data.maintenance === false ? (
				<>
					<Header
						title={`${settings.data.title} API`}
						description="Learn how to programatically communicate with my DB!"
					/>
					<section className="py-5"></section>
				</>
			) : (
				<ErrorPage />
			)}
		</>
	);
};

export default APIIndex;
