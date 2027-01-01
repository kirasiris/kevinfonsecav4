import { Suspense } from "react";
import { fetchurl } from "@/helpers/setTokenOnServer";
import List from "@/components/nfabusiness/wishlists/list";
import { ListSkeleton } from "@/components/nfabusiness/skeletons";

async function getWishlist(params) {
	const res = await fetchurl(
		`/protected/stripe/wishlists${params}`,
		"GET",
		"no-cache",
	);
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const DashboardWishlistIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";
	const wishlist = getWishlist(`?page=${page}&limit=${limit}&sort=${sort}`);

	return (
		<div className="container-fluid px-0">
			{/* HERE GOES THE STATUS MENU - IF ITS EVER NEEDED */}
			<div className="card rounded-0">
				<Suspense
					key={new URLSearchParams(awtdSearchParams).toString()}
					fallback={<ListSkeleton section="wishlists" rows={limit} />}
				>
					<List
						allLink="/nfabusiness/wishlist"
						pageText="Wishlists"
						addLink="/nfabusiness/wishlist/create"
						searchOn="/nfabusiness/wishlist"
						searchedKeyword=""
						objects={wishlist}
						searchParams={awtdSearchParams}
						statusFilter=""
					/>
				</Suspense>
			</div>
		</div>
	);
};

export default DashboardWishlistIndex;
