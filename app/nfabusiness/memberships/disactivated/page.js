import { Suspense } from "react";
import { fetchurl, getUserOnServer } from "@/helpers/setTokenOnServer";
import NFAStatusesMenu from "@/components/global/globalstatusesmenu";
import List from "@/components/nfabusiness/memberships/list";
import { ListSkeleton } from "@/components/nfabusiness/skeletons";

async function getMembershipsPublished(params) {
	const res = await fetchurl(
		`/global/memberships${params}&active=false`,
		"GET",
		"no-cache",
	);

	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const NFAMembershipsPublishedIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";

	const auth = await getUserOnServer();
	const memberships = getMembershipsPublished(
		`?page=${page}&limit=${limit}&sort=${sort}`,
	);

	return (
		<div className="container-fluid px-0">
			<NFAStatusesMenu
				allLink="/nfabusiness/memberships"
				publishedLink=""
				draftLink=""
				scheduledLink=""
				trashedLink=""
				categoriesLink=""
				categoryType=""
				pendingLink=""
				fbiDeniedLink=""
				acquiredLink=""
				disposedLink=""
				activatedLink="/nfabusiness/memberships/activated"
				disactivatedLink="/nfabusiness/memberships/disactivated"
			/>
			<div className="card rounded-0">
				<Suspense
					key={new URLSearchParams(awtdSearchParams).toString()}
					fallback={<ListSkeleton section="memberships" rows={limit} />}
				>
					<List
						stripeChargesEnabled={auth?.userStripeChargesEnabled}
						allLink="/nfabusiness/memberships"
						pageText="Memberships"
						addLink="/nfabusiness/memberships/create"
						searchOn="/nfabusiness/memberships"
						searchedKeyword=""
						objects={memberships}
						searchParams={awtdSearchParams}
						statusFilter=""
					/>
				</Suspense>
			</div>
		</div>
	);
};

export default NFAMembershipsPublishedIndex;
