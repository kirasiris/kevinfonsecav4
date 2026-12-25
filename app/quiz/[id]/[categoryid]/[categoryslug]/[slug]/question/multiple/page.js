import { Suspense } from "react";
import { notFound } from "next/navigation";
import Header from "@/layout/header";
import Loading from "@/app/quiz/loading";
import { fetchurl } from "@/helpers/setTokenOnServer";
import Globalcontent from "@/layout/content";
import ErrorPage from "@/layout/errorpage";
import List from "@/components/quiz/multiplepagequestionlist";
import { buildMetadata } from "@/helpers/metadata";
import { getGlobalData } from "@/helpers/globalData";

async function getQuiz(params) {
	const res = await fetchurl(`/global/quizzes${params}`, "GET", "no-cache");
	if (!res.success) notFound();
	return res;
}

async function getQuestions(params) {
	const res = await fetchurl(`/global/questions${params}`, "GET", "no-cache");
	return res;
}

export async function generateMetadata({ params }) {
	const awtdParams = await params;
	const { settings } = await getGlobalData();
	const getQuizzesData = getQuiz(`/${awtdParams.id}`);
	const quiz = await getQuizzesData;

	return buildMetadata({
		title: `${settings?.data?.title} - ${quiz.data.title}`,
		description: quiz.data.excerpt || quiz.data.text,
		favicon: settings?.data?.favicon?.location?.secure_location,
		postImage: quiz.data.files.avatar.location.secure_location,
		imageWidth: "",
		imageHeight: "",
		videoWidth: "",
		videoHeight: "",
		card: "summary",
		robots: "",
		category: quiz.data.category.title,
		url: `/quiz/${quiz.data._id}/${quiz.data.category._id}/${quiz.data.category.slug}/${quiz.data.slug}/question/multiple`,
		author: quiz.data.user.name,
		createdAt: quiz.data.createdAt,
		updatedAt: quiz.data.updatedAt,
		locales: "",
		posType: "quiz",
	});
}

const QuizMultiplePageRead = async ({ params, searchParams }) => {
	const awtdParams = await params;
	const awtdSearchParams = await searchParams;
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 1;
	const sort = awtdSearchParams.sort || "-publishedAt";

	const { settings } = await getGlobalData();

	const getQuizzesData = getQuiz(`/${awtdParams.id}`);

	const getQuestionsData = getQuestions(
		`?resourceId=${awtdParams.id}&page=${page}&limit=${limit}&sort=${sort}&status=published&decrypt=true`,
	);

	const [quiz, questions] = await Promise.all([
		getQuizzesData,
		getQuestionsData,
	]);

	return (
		<>
			{settings?.data?.maintenance === false ? (
				<Suspense fallback={<Loading />}>
					<Header title={quiz.data.title} />
					<section className="py-5">
						<div className="container">
							{quiz.data.status === "published" ||
							awtdSearchParams.isAdmin === "true" ? (
								<div className="row">
									<Globalcontent containerClasses="col-lg-12">
										<article>
											<section className="mb-4">
												<List
													object={quiz}
													objects={questions}
													params={awtdParams}
													searchParams={awtdSearchParams}
												/>
											</section>
										</article>
									</Globalcontent>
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

export default QuizMultiplePageRead;
