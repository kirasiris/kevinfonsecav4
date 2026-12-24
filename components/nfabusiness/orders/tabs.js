import NFAStatusesMenu from "@/components/global/globalstatusesmenu";

/**
 * Every shelf an order can sit on, in the order the shop works through them.
 *
 * Kept in one place because there are eight of them now: a tab added here
 * shows up on every orders page at once, including the loading skeleton
 */
const OrdersTabs = () => {
	return (
		<NFAStatusesMenu
			allLink="/nfabusiness/orders"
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
			paidLink="/nfabusiness/orders/paid"
			shippedLink="/nfabusiness/orders/shipped"
			deliveredLink="/nfabusiness/orders/delivered"
			cancelledLink="/nfabusiness/orders/cancelled"
			refundRequestedLink="/nfabusiness/orders/refundrequested"
			partiallyRefundedLink="/nfabusiness/orders/partiallyrefunded"
			refundedLink="/nfabusiness/orders/refunded"
			refundFailedLink="/nfabusiness/orders/refundfailed"
		/>
	);
};

export default OrdersTabs;
