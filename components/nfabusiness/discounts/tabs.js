import NFAStatusesMenu from "@/components/global/globalstatusesmenu";

// A code is only ever on one of three shelves: live, being written, or binned
const DiscountsTabs = () => {
	return (
		<NFAStatusesMenu
			allLink="/nfabusiness/discounts"
			publishedLink="/nfabusiness/discounts/published"
			draftLink="/nfabusiness/discounts/draft"
			scheduledLink=""
			trashedLink="/nfabusiness/discounts/trashed"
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
	);
};

export default DiscountsTabs;
