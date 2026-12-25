import { Suspense } from "react";
import { notFound } from "next/navigation";
import Loading from "@/app/course/loading";
import ErrorPage from "@/layout/errorpage";
import { fetchurl, getUserOnServer } from "@/helpers/setTokenOnServer";
import List from "@/components/chapter/list";
import Jumbotron from "@/components/course/jumbotron";
import { buildMetadata } from "@/helpers/metadata";
import { getGlobalData } from "@/helpers/globalData";

async function getCourse(params) {
	const res = await fetchurl(
		`/extras/stripe/courses${params}`,
		"GET",
		"no-cache",
	);
	if (!res.success) notFound();
	return res;
}

async function getCourseLessons(params) {
	const res = await fetchurl(`/videos${params}`, "GET", "no-cache");
	return res;
}

async function getCourseStudents(params) {
	const res = await fetchurl(`/subscribers${params}`, "GET", "no-cache");
	return res;
}

export async function generateMetadata({ params }) {
	const awtdParams = await params;
	const { settings } = await getGlobalData();
	const getCoursesData = getCourse(`/${awtdParams.id}`);
	const course = await getCoursesData;

	return buildMetadata({
		title: `${settings?.data?.title} - ${course.data.title}`,
		description: course.data.excerpt || course.data.text,
		favicon: settings?.data?.favicon?.location?.secure_location,
		postImage: course.data.files.avatar.location.secure_location,
		imageWidth: "",
		imageHeight: "",
		videoWidth: "",
		videoHeight: "",
		card: "summary",
		robots: "",
		category: course.data.category.title,
		url: `/course/${course?.data?._id}/${course?.data?.category}/${course?.data?.sub_category}/${course?.data?.slug}/index`,
		author: course.data.user.name,
		createdAt: course.data.createdAt,
		updatedAt: course.data.updatedAt,
		locales: "",
		posType: "blog",
	});
}

const CourseLessonsIndex = async ({ params, searchParams }) => {
	const awtdParams = await params;
	const awtdSearchParams = await searchParams;
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 1000;
	const sort = awtdSearchParams.sort || "-publishedAt";
	const decrypt = awtdSearchParams.decrypt === "true" ? "&decrypt=true" : "";

	const { settings } = await getGlobalData();

	const auth = await getUserOnServer();

	const getCoursesData = getCourse(`/${awtdParams.id}`);

	const getCourseLessonsData = getCourseLessons(
		`?resourceId=${awtdParams.id}&sort=orderingNumber&onModel=Course`,
	);

	const getCourseStudentsData = getCourseStudents(
		`?resourceId=${awtdParams.id}&page=${page}&limit=${limit}&sort=${sort}&onModel=Course${decrypt}`,
	);

	const verifyUserEnrollment = getCourseStudents(
		`?user=${
			auth ? auth.userId : process.env.NEXT_PUBLIC_ADMIN_ACCOUNT_ID
		}&resourceId=${awtdParams.id}&onModel=Course`,
	);

	const [course, lessons, enrolledstudents, verifyAuthEnrollment] =
		await Promise.all([
			getCoursesData,
			getCourseLessonsData,
			getCourseStudentsData,
			verifyUserEnrollment,
		]);

	return (
		<>
			{settings?.data?.maintenance === false ? (
				<Suspense fallback={<Loading />}>
					<Jumbotron
						auth={auth}
						object={course}
						enrollmentVerification={verifyAuthEnrollment}
						imageWidth="440"
						imageHeight="570"
					/>
					<List
						object={course}
						objects={lessons}
						students={enrolledstudents}
						isAdmin={false}
						searchParams={awtdSearchParams}
						isIndex={true}
						linkToShare={`/course/${course?.data?._id}/${course?.data?.category}/${course?.data?.sub_category}/${course?.data?.slug}/index`}
						postType="course"
						onModel="Course"
					/>
				</Suspense>
			) : (
				<ErrorPage />
			)}
		</>
	);
};

export default CourseLessonsIndex;
