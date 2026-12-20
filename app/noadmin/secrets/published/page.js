import { Suspense } from "react";
import { fetchurl } from "@/helpers/setTokenOnServer";
import AdminStatusesMenu from "@/components/global/globalstatusesmenu";
import List from "@/components/noadmin/secrets/list";
import { ListSkeleton } from "@/components/noadmin/skeletons";
import NsfwFilter, {
	nsfwQueryOf,
	nsfwValueOf,
} from "@/components/noadmin/secrets/nsfwfilter";

async function getSecrets(params) {
	const res = await fetchurl(
		`/global/secrets${params}&status=published`,
		"GET",
		"no-cache",
	);
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const AdminSecretsPublishedIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";
	const query = `?limit=${limit}&sort=${sort}&decrypt=true${nsfwQueryOf(awtdSearchParams)}`;

	const secrets = getSecrets(query);

	return (
		<div className="container-fluid px-0">
			<AdminStatusesMenu
				allLink="/noadmin/secrets"
				publishedLink="/noadmin/secrets/published"
				draftLink="/noadmin/secrets/draft"
				scheduledLink=""
				trashedLink="/noadmin/secrets/trashed"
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
			<NsfwFilter
				pathname="/noadmin/secrets/published"
				searchParams={awtdSearchParams}
			/>
			<div className="card rounded-0">
				<Suspense
					key={new URLSearchParams(awtdSearchParams).toString()}
					fallback={<ListSkeleton section="secrets" rows={limit} />}
				>
					<List
						allLink="/noadmin/secrets"
						pageText="Secrets"
						addLink="/noadmin/secrets/create"
						searchOn="/noadmin/secrets"
						searchedKeyword=""
						objects={secrets}
						searchParams={awtdSearchParams}
						nsfwFilter={nsfwValueOf(awtdSearchParams)}
						statusFilter="published"
						loadMoreUrl={`/global/secrets${query}&status=published`}
					/>
				</Suspense>
			</div>
		</div>
	);
};

export default AdminSecretsPublishedIndex;
