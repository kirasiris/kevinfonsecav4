import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import Header from "@/layout/header";
import Loading from "@/app/quiz/loading";
import ExportModal from "@/components/global/exportmodal";
import AuthorBox from "@/components/global/authorbox";
// import ParseHtml from "@/layout/parseHtml";
import ReportModal from "@/components/global/reportmodal";
import { fetchurl } from "@/helpers/setTokenOnServer";
import Globalcontent from "@/layout/content";
import ErrorPage from "@/layout/errorpage";
import ArticleHeader from "@/components/global/articleheader";
import NewsletterForm from "@/components/global/newsletter";
import ParseHtml from "@/layout/parseHtml";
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
		url: `/quiz/${quiz.data._id}/${quiz.data.category._id}/${quiz.data.category.slug}/${quiz.data.slug}`,
		author: quiz.data.user.name,
		createdAt: quiz.data.createdAt,
		updatedAt: quiz.data.updatedAt,
		locales: "",
		posType: "quiz",
	});
}

const QuizRead = async ({ params, searchParams }) => {
	const awtdParams = await params;
	const awtdSearchParams = await searchParams;
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 15;
	const sort = awtdSearchParams.sort || "-publishedAt";

	const { settings } = await getGlobalData();

	const getQuizzesData = getQuiz(`/${awtdParams.id}`);

	const getQuestionsData = getQuestions(
		`?resourceId=${awtdParams.id}&page=${page}&limit=${limit}&sort=${sort}&status=published`,
	);

	const [quiz, questions] = await Promise.all([
		getQuizzesData,
		getQuestionsData,
	]);

	const singlePageLink = () => {
		return (
			questions?.data?.length >= 0 && (
				<div className="d-grid gap-2 col-12 mt-3 mb-3">
					<Link
						href={{
							pathname: `/quiz/${quiz?.data?._id}/${quiz?.data?.category?._id}/${quiz?.data?.category?.slug}/${quiz?.data?.slug}/question/single`,
							query: {
								page: 1,
							},
						}}
						className="btn btn-secondary btn-sm"
					>
						Start test
					</Link>
				</div>
			)
		);
	};

	const multiplePageLink = () => {
		return (
			questions?.data?.length >= 0 && (
				<div className="d-grid gap-2 col-12 mt-3 mb-3">
					<Link
						href={{
							pathname: `/quiz/${quiz?.data?._id}/${quiz?.data?.category?._id}/${quiz?.data?.category?.slug}/${quiz?.data?.slug}/question/multiple`,
							query: {
								page: 1,
							},
						}}
						className="btn btn-secondary btn-sm"
					>
						Start test
					</Link>
				</div>
			)
		);
	};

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
											<ArticleHeader
												object={quiz}
												url={`/quiz/category/${quiz?.data?.category?._id}/${quiz?.data?.category?.slug}`}
											/>
											<figure className="mb-4">
												<Image
													src={
														quiz.data.files?.avatar?.location
															?.secure_location ||
														`https://picsum.photos/300/200?blur`
													}
													className="img-fluid w-100 rounded-0"
													alt={`${quiz?.data.title}'s featured image`}
													width={`300`}
													height={`200`}
													priority
												/>
											</figure>
											<section>
												{quiz?.data?.singlePage && singlePageLink()}
												{!quiz?.data?.singlePage && multiplePageLink()}
												<h2>Instructions</h2>
												<ParseHtml text={quiz?.data?.text} />
												<ul className="list-group mt-2 mb-3">
													<li className="list-group-item">
														<p className="m-0">
															Number&nbsp;of&nbsp;questions:&nbsp;
															{questions.data?.length || "0"}
														</p>
													</li>
													<li className="list-group-item">
														<p className="m-0">
															Category:&nbsp;
															{quiz.data.category?.title || "No category"}
														</p>
													</li>
													<li className="list-group-item">
														<p className="m-0">
															Duration:&nbsp;{quiz.data.duration}
														</p>
													</li>
													<li className="list-group-item">
														<p className="m-0">
															Minimum&nbsp;score:&nbsp;{quiz.data.minimumScore}
														</p>
													</li>
													<li className="list-group-item">
														<p className="m-0">
															Maximum&nbsp;score:&nbsp;{quiz.data.maximumScore}
														</p>
													</li>
													<li className="list-group-item">
														<p className="m-0">
															Attempts&nbsp;allowed:&nbsp;{quiz.data.attempts}
														</p>
													</li>
													<li className="list-group-item">
														<p className="m-0">
															Format:&nbsp;
															{quiz.data.singlePage
																? "Single page"
																: "Multiple pages"}
														</p>
													</li>
												</ul>
												{quiz?.data?.singlePage && singlePageLink()}
												{!quiz?.data?.singlePage && multiplePageLink()}
												<NewsletterForm
													sectionClassList="text-bg-dark text-center pt-3 pb-3 mb-4"
													headingClassList=""
												/>
												<div className="float-start">
													{quiz?.data?.category && (
														<ExportModal
															linkToShare={`/quiz/${quiz?.data?._id}/${quiz?.data?.category?._id}/${quiz?.data?.category.slug}/${quiz?.data?.slug}`}
															object={quiz?.data}
														/>
													)}
												</div>
												<div className="float-end">
													<ReportModal
														resourceId={quiz?.data?._id}
														postType="quiz"
														onModel="Quiz"
													/>
												</div>
												<div style={{ clear: "both" }} />
												<AuthorBox author={quiz?.data?.user} />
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

export default QuizRead;
