import { Suspense } from "react";
import { fetchurl } from "@/helpers/setTokenOnServer";
import AdminStatusesMenu from "@/components/global/globalstatusesmenu";
import FflImporter from "@/components/noadmin/ffls/importer";
import FflSearch from "@/components/noadmin/ffls/search";
import FflStatus from "@/components/noadmin/ffls/status";
import { FflStatusSkeleton } from "@/components/noadmin/ffls/skeletons";

async function getFflStatus() {
	const res = await fetchurl(`/noadmin/ffls/status`, "GET", "no-cache");
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

// The import itself runs in the browser: the ATF download is ~11MB and the API
// takes it in 100kb chunks, so the file never passes through this page.
const AdminFflsIndex = async () => {
	const status = getFflStatus();

	return (
		<div className="container-fluid px-0">
			<AdminStatusesMenu
				allLink="/noadmin/ffls"
				publishedLink=""
				draftLink=""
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
			<Suspense fallback={<FflStatusSkeleton />}>
				<FflStatus status={status} />
			</Suspense>
			<FflSearch />
			<FflImporter />
		</div>
	);
};

export default AdminFflsIndex;
