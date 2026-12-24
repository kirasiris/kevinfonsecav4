import NFAStatusesMenu from "@/components/global/globalstatusesmenu";

// A secret is either one somebody can call with or one that was turned off
const ApiTokensTabs = () => {
	return (
		<NFAStatusesMenu
			allLink="/nfabusiness/apitokens"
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
			activatedLink="/nfabusiness/apitokens/activated"
			disactivatedLink="/nfabusiness/apitokens/disactivated"
		/>
	);
};

export default ApiTokensTabs;
