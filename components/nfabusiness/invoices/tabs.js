import NFAStatusesMenu from "@/components/global/globalstatusesmenu";

/**
 * Where an invoice can sit. There is no draft here on purpose: an invoice is
 * only ever written once the money has actually moved, so the shelves are
 * what happened to it afterwards
 */
const InvoicesTabs = () => {
	return (
		<NFAStatusesMenu
			allLink="/nfabusiness/invoices"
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
			paidLink="/nfabusiness/invoices/paid"
			shippedLink=""
			deliveredLink=""
			cancelledLink=""
			refundRequestedLink=""
			partiallyRefundedLink="/nfabusiness/invoices/partiallyrefunded"
			refundedLink="/nfabusiness/invoices/refunded"
			refundFailedLink=""
			voidLink="/nfabusiness/invoices/void"
		/>
	);
};

export default InvoicesTabs;
