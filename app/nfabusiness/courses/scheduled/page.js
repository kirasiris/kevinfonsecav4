import { Suspense } from "react";
import { fetchurl, getUserOnServer } from "@/helpers/setTokenOnServer";
import NFAStatusesMenu from "@/components/global/globalstatusesmenu";
import List from "@/components/nfabusiness/courses/list";
import { ListSkeleton } from "@/components/nfabusiness/skeletons";

async function getCourses(params) {
	const res = await fetchurl(
		`/global/courses${params}&postType=course&status=scheduled`,
		"GET",
		"no-cache",
	);
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const NFACoursesScheduledIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";

	const auth = await getUserOnServer();
	const courses = getCourses(`?page=${page}&limit=${limit}&sort=${sort}`);

	return (
		<div className="container-fluid px-0">
			<NFAStatusesMenu
				allLink="/nfabusiness/courses"
				publishedLink="/nfabusiness/courses/published"
				draftLink="/nfabusiness/courses/draft"
				scheduledLink="/nfabusiness/courses/scheduled"
				trashedLink="/nfabusiness/courses/trashed"
				filledLink=""
				categoriesLink=""
				categoryType=""
				pendingLink=""
				fbiDeniedLink=""
				acquiredLink=""
				disposedLink=""
				activatedLink=""
				disactivatedLink=""
			/>
			<div className="card rounded-0">
				<Suspense
					key={new URLSearchParams(awtdSearchParams).toString()}
					fallback={<ListSkeleton section="courses" rows={limit} />}
				>
					<List
						stripeChargesEnabled={auth?.userStripeChargesEnabled}
						allLink="/nfabusiness/courses"
						pageText="Courses"
						addLink="/nfabusiness/courses/create"
						searchOn="/nfabusiness/courses"
						searchedKeyword=""
						objects={courses}
						searchParams={awtdSearchParams}
						statusFilter="scheduled"
						postType="course"
					/>
				</Suspense>
			</div>
		</div>
	);
};

export default NFACoursesScheduledIndex;
