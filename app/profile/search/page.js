import { fetchurl } from "@/helpers/setTokenOnServer";
import Header from "@/layout/header";
import ProfilesList from "@/components/profile/profileslist";
import ErrorPage from "@/layout/errorpage";
import { buildMetadata } from "@/helpers/metadata";
import { getGlobalData } from "@/helpers/globalData";

async function getProfiles(params) {
	const res = await fetchurl(`/global/users${params}`, "GET", "no-cache");
	return res;
}

export async function generateMetadata({ searchParams }) {
	const awtdSearchParams = await searchParams;
	const keyword = awtdSearchParams.keyword || "";
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";
	const keywordQuery =
		keyword !== "" && keyword !== undefined ? `&keyword=${keyword}` : "";
	const { settings } = await getGlobalData();

	return buildMetadata({
		title: `${settings?.data?.title} - Search results of ${keyword}`,
		description: "Search results...",
		favicon: settings?.data?.favicon?.location?.secure_location,
		postImage: settings.data.showcase_image?.location?.secure_location,
		imageWidth: "",
		imageHeight: "",
		videoWidth: "",
		videoHeight: "",
		card: "summary",
		robots: "",
		category: "",
		url: `/profile/search?page=${page}&limit=${limit}&sort=${sort}${keywordQuery}`,
		author: "",
		createdAt: "",
		updatedAt: "",
		locales: "",
		posType: "page",
	});
}

const ProfileSearchIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const keyword = awtdSearchParams.keyword || "";
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";
	const keywordQuery =
		keyword !== "" && keyword !== undefined ? `&keyword=${keyword}` : "";
	const decrypt = awtdSearchParams.decrypt === "true" ? "&decrypt=true" : "";

	const { settings } = await getGlobalData();

	const getProfilesData = getProfiles(
		`?page=${page}&limit=${limit}&sort=${sort}&isEmailConfirmed=true${keywordQuery}${decrypt}`,
	);

	const profiles = getProfilesData;

	return (
		<>
			{settings?.data?.maintenance === false ? (
				<>
					<Header title={keyword} description="Search results..." />
					<ProfilesList objects={profiles} searchParams={awtdSearchParams} />
				</>
			) : (
				<ErrorPage />
			)}
		</>
	);
};

export default ProfileSearchIndex;
