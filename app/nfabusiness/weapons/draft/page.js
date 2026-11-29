import { fetchurl } from "@/helpers/setTokenOnServer";
import NFAStatusesMenu from "@/components/global/globalstatusesmenu";
import List from "@/components/nfabusiness/weapons/list";

async function getWeapons(params) {
	const res = await fetchurl(
		`/noadmin/weapons${params}&status=draft`,
		"GET",
		"no-cache",
	);
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const NFAWeaponsDraftIndex = async ({ params, searchParams }) => {
	const awtdParams = await params;
	const awtdSearchParams = await searchParams;
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";

	const weapons = await getWeapons(`?page=${page}&limit=${limit}&sort=${sort}`);

	return (
		<div className="container-fluid px-0">
			<NFAStatusesMenu
				allLink="/nfabusiness/weapons"
				publishedLink="/nfabusiness/weapons/published"
				draftLink="/nfabusiness/weapons/draft"
				scheduledLink=""
				trashedLink=""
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
				<List
					allLink="/nfabusiness/weapons"
					pageText="Weapons"
					addLink="/nfabusiness/weapons/create"
					searchOn="/nfabusiness/weapons"
					searchedKeyword=""
					objects={weapons}
					searchParams={awtdSearchParams}
					statusFilter="draft"
				/>
			</div>
		</div>
	);
};

export default NFAWeaponsDraftIndex;
