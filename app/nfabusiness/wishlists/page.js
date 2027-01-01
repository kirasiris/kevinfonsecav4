import { Suspense } from "react";
import { fetchurl } from "@/helpers/setTokenOnServer";
import List from "@/components/nfabusiness/wishlists/list";
import { ListSkeleton } from "@/components/nfabusiness/skeletons";

const savedAt = (item) => new Date(item?.createdAt || 0).getTime();

const titleOf = (item) => `${item?.resourceId?.title || ""}`;

const SORTERS = {
	"-createdAt": (a, b) => savedAt(b) - savedAt(a),
	createdAt: (a, b) => savedAt(a) - savedAt(b),
	title: (a, b) => titleOf(a).localeCompare(titleOf(b)),
	"-title": (a, b) => titleOf(b).localeCompare(titleOf(a)),
};

async function getWishlist({ page, limit, sort }) {
	const res = await fetchurl(`/protected/stripe/wishlists`, "GET", "no-cache");

	if (res instanceof Error) return { status: "error", message: res.message };

	if (!res?.success) return res;

	const items = [...(res.data?.items || [])].sort(
		SORTERS[sort] || SORTERS["-createdAt"],
	);
	const totalpages = Math.max(1, Math.ceil(items.length / limit));
	const current = Math.min(Math.max(page, 1), totalpages);
	const startIndex = (current - 1) * limit;

	return {
		...res,
		wishlistId: res.data?._id || ``,
		data: items.slice(startIndex, startIndex + limit),
		count: Math.min(limit, Math.max(0, items.length - startIndex)),
		countAll: items.length,
		pagination: { current, totalpages },
	};
}

const NFAWishlistsIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const page = Number(awtdSearchParams.page) || 1;
	const limit = Number(awtdSearchParams.limit) || 10;
	const sort = awtdSearchParams.sort || "-createdAt";

	const wishlist = getWishlist({ page, limit, sort });

	return (
		<div className="container-fluid px-0">
			{/* HERE GOES THE STATUS MENU - IF ITS EVER NEEDED */}
			<div className="card rounded-0">
				<Suspense
					key={new URLSearchParams(awtdSearchParams).toString()}
					fallback={<ListSkeleton section="wishlists" rows={limit} />}
				>
					<List
						allLink="/nfabusiness/wishlists"
						pageText="Wishlist"
						addLink=""
						searchOn=""
						searchedKeyword=""
						objects={wishlist}
						searchParams={awtdSearchParams}
					/>
				</Suspense>
			</div>
		</div>
	);
};

export default NFAWishlistsIndex;
