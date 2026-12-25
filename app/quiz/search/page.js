import { fetchurl } from "@/helpers/setTokenOnServer";
import Header from "@/layout/header";
import List from "@/components/quiz/list";
import ErrorPage from "@/layout/errorpage";
import { buildMetadata } from "@/helpers/metadata";
import { getGlobalData } from "@/helpers/globalData";

async function getQuizzes(params) {
	const res = await fetchurl(`/global/quizzes${params}`, "GET", "no-cache");
	return res;
}

async function getCategories(params) {
	const res = await fetchurl(`/global/categories${params}`, "GET", "no-cache");
	return res;
}

export async function generateMetadata({ searchParams }) {
	const awtdSearchParams = await searchParams;
	const keyword = awtdSearchParams.keyword || "";
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-publishedAt";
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
		url: `/quiz/search?page=${page}&limit=${limit}&sort=${sort}${keywordQuery}`,
		author: "",
		createdAt: "",
		updatedAt: "",
		locales: "",
		posType: "page",
	});
}

const QuizSearchIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const keyword = awtdSearchParams.keyword || "";
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-publishedAt";
	const keywordQuery =
		keyword !== "" && keyword !== undefined ? `&keyword=${keyword}` : "";
	const decrypt = awtdSearchParams.decrypt === "true" ? "&decrypt=true" : "";

	const { settings } = await getGlobalData();

	const getFeaturedQuizData = getQuizzes(
		`?featured=true&status=published${decrypt}`,
	);

	const getQuizzesData = getQuizzes(
		`?page=${page}&limit=${limit}&sort=${sort}&status=published${keywordQuery}${decrypt}`,
	);

	const getCategoriesData = getCategories(`?categoryType=quiz`);

	const featured = getFeaturedQuizData;
	const quizzes = getQuizzesData;
	const categories = getCategoriesData;

	return (
		<>
			{settings?.data?.maintenance === false ? (
				<>
					<Header title={`${keyword}`} description="Search results..." />
					<List
						featured={featured}
						objects={quizzes}
						searchParams={awtdSearchParams}
						categories={categories}
					/>
				</>
			) : (
				<ErrorPage />
			)}
		</>
	);
};

export default QuizSearchIndex;
