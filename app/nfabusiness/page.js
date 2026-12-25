import BarChart from "@/components/noadmin/dashboard/barchart";
import DoughnutChart from "@/components/noadmin/dashboard/doughnutchart";
import RecentTransfers from "@/components/nfabusiness/dashboard/recenttransfers";
import InventoryWatch from "@/components/nfabusiness/dashboard/inventorywatch";
import RecentRequests from "@/components/nfabusiness/dashboard/recentrequests";
import RecentComments from "@/components/noadmin/dashboard/recentcomments";
import NewsFeed from "@/components/noadmin/dashboard/newsfeed";
import { PanelEmpty } from "@/components/noadmin/dashboard/panel";
import {
	StreamedCard,
	StreamedPanel,
} from "@/components/noadmin/dashboard/streamed";
import {
	ChartSkeleton,
	ListSkeleton,
} from "@/components/noadmin/dashboard/skeletons";
import Header from "@/layout/header";
import { fetchurl } from "@/helpers/setTokenOnServer";
import {
	getItems,
	getTotal,
	isPublished,
} from "@/helpers/dashboard/dashboardstats";
import {
	buildBusinessDashboard,
	formatUSD,
} from "@/helpers/dashboard/businessstats";
import { getDashboardNews } from "@/helpers/newsfeed";

const ALL = `limit=500`;

const listQuery = {
	page: 1,
	limit: 10,
};

async function getApi(path) {
	try {
		return await fetchurl(path, "GET", "default");
	} catch {
		return { success: false };
	}
}

const getGlobal = (resource, params = "") =>
	getApi(`/global/${resource}${params}`);

// Published feeds, read straight from the publishers. One of them being down
// is already handled inside the helper; this is for the rest
const getNews = async (topics) => {
	try {
		return await getDashboardNews({ topics });
	} catch {
		return { items: [], unavailable: [] };
	}
};

const isEmptyList = (res) =>
	res?.status === "fail" && /does not exist/i.test(res?.message || "");

const loaded = (res, text) =>
	res?.success || isEmptyList(res) ? text : `Could not load`;

const statsOf = (sources) =>
	buildBusinessDashboard(
		Object.fromEntries(
			Object.entries(sources).map(([key, res]) => [key, getItems(res)]),
		),
	);

const catalogOf = (products) => {
	const catalog = getItems(products);
	const byType = (type) => catalog.filter((p) => p.postType === type);
	return {
		courses: byType("course"),
		goods: byType("product"),
		listings: byType("realestate"),
	};
};

const NFAAdminHome = async () => {
	const transfers = getGlobal("weaponacquisitionsdisposals", `?${ALL}`);
	const companies = getGlobal("companies", `?${ALL}`);
	const products = getGlobal("products", `?${ALL}`);
	const requests = getGlobal("contactemails", `?${ALL}&postType=service`);
	const reviews = getGlobal("comments", `?postType=review&${ALL}`);
	const weapons = getApi(`/protected/weapons?${ALL}`);
	const orders = getApi(`/noadmin/stripe/orders?${ALL}`);
	// This dashboard runs the gun shop, so it reads the law it sells under;
	// the technology half of the same feeds belongs on /noadmin
	const news = getNews(["Firearms law"]);

	return (
		<div className="container-fluid px-0">
			<Header
				title={`Welcome back!, Root`}
				description="This is the place where you have the full control of your website. Feel free to play with it as you like!"
			/>
			<div className="row">
				<StreamedCard
					colClass="col-md-6 col-xl-4"
					textClass="display-4"
					title="Acquisition and Disposals"
					data={transfers}
					text={(res) => getTotal(res) || `0`}
					subtext={(res) => {
						const stats = statsOf({ transfers: res });
						return loaded(
							res,
							`${stats.disposed} disposed · ${stats.onHand} on hand · ${formatUSD(stats.feesCollected)} in fees`,
						);
					}}
					myLink="/nfabusiness/acquisitionsdisposals"
					myQuery={listQuery}
				/>
				<StreamedCard
					colClass="col-md-6 col-xl-4"
					textClass="display-4"
					title="Products"
					data={products}
					text={(res) => catalogOf(res).goods.length}
					subtext={(res) =>
						loaded(
							res,
							`${catalogOf(res).goods.filter((p) => p.inStock).length} in stock · ${statsOf({ catalog: res }).lowStock} low on stock`,
						)
					}
					myLink="/nfabusiness/products"
					myQuery={listQuery}
				/>
				<StreamedCard
					colClass="col-md-6 col-xl-4"
					textClass="display-4"
					title="Courses"
					data={products}
					text={(res) => catalogOf(res).courses.length}
					subtext={(res) => {
						const { courses } = catalogOf(res);
						return loaded(
							res,
							`${courses.filter(isPublished).length} published · ${courses.filter((c) => c.isFree).length} free`,
						);
					}}
					myLink="/nfabusiness/courses"
					myQuery={listQuery}
				/>
				<StreamedCard
					colClass="col-md-6 col-xl-4"
					textClass="display-4"
					title="Real Estate"
					data={products}
					text={(res) => catalogOf(res).listings.length}
					subtext={(res) =>
						loaded(
							res,
							`${catalogOf(res).listings.filter((l) => l.active).length} active listings`,
						)
					}
					myLink="/nfabusiness/realestates"
					myQuery={listQuery}
				/>
				<StreamedCard
					colClass="col-md-6 col-xl-4"
					textClass="display-4"
					title="Companies"
					data={companies}
					text={(res) => getTotal(res) || `0`}
					subtext={(res) =>
						loaded(res, `${getItems(res).filter(isPublished).length} published`)
					}
					myLink="/nfabusiness/companies"
					myQuery={listQuery}
				/>
				<StreamedCard
					colClass="col-md-6 col-xl-4"
					textClass="display-4"
					title="Catalog value"
					data={products}
					text={(res) => formatUSD(statsOf({ catalog: res }).catalogValue)}
					subtext={(res) => loaded(res, `List price × units in stock`)}
					myLink="/nfabusiness/products"
					myQuery={listQuery}
				/>
				<StreamedCard
					colClass="col-md-6 col-xl-4"
					textClass="display-4"
					title="Service Requests"
					data={requests}
					text={(res) => getTotal(res) || `0`}
					subtext={(res) => {
						const stats = statsOf({ requests: res });
						return loaded(
							res,
							`${stats.unreadRequests} unread · ${stats.requestsLast30Days} in the last 30 days`,
						);
					}}
					myLink="/nfabusiness/serviceemails"
					myQuery={listQuery}
				/>
				<StreamedCard
					colClass="col-md-6 col-xl-4"
					textClass="display-4"
					title="Service Reviews"
					data={reviews}
					text={(res) => getTotal(res) || `0`}
					subtext={(res) => {
						const { averageRating } = statsOf({ reviews: res });
						return loaded(
							res,
							averageRating
								? `${averageRating} average rating`
								: `No ratings yet`,
						);
					}}
					myLink="/nfabusiness/reviews"
					myQuery={listQuery}
				/>
				<StreamedCard
					colClass="col-md-6 col-xl-4"
					textClass="display-4"
					title="Orders"
					data={orders}
					text={(res) => getTotal(res) || `0`}
					subtext={(res) => {
						const stats = statsOf({ orders: res });
						return loaded(
							res,
							`${stats.paidOrders} paid · ${stats.ordersLast30Days} in the last 30 days · ${formatUSD(stats.revenue)} kept`,
						);
					}}
					myLink="/nfabusiness/orders"
					myQuery={listQuery}
				/>
				<StreamedCard
					colClass="col-md-6 col-xl-4"
					textClass="display-4"
					title="Refunds to decide"
					data={orders}
					text={(res) => statsOf({ orders: res }).refundsWaiting}
					subtext={(res) => {
						const stats = statsOf({ orders: res });
						return loaded(
							res,
							`${stats.refundsPaidOut} sent back · ${formatUSD(stats.refundedValue)} returned`,
						);
					}}
					myLink="/nfabusiness/orders/refundrequested"
					myQuery={listQuery}
				/>
				<StreamedCard
					colClass="col-md-6 col-xl-4"
					textClass="display-4"
					title="Weapons"
					data={weapons}
					text={(res) => getTotal(res) || `0`}
					subtext={(res) =>
						loaded(res, statsOf({ weapons: res }).weaponTypes || `In inventory`)
					}
					myLink="/nfabusiness/weapons"
					myQuery={listQuery}
				/>
			</div>
			<div className="row">
				<StreamedPanel
					title="Acquisitions & dispositions"
					subtitle="Received vs. disposed per month"
					colClasses="col-lg-8"
					data={{ transfers }}
					fallback={<ChartSkeleton variant="bars" height={300} />}
				>
					{(sources) => {
						const { transferFlow } = statsOf(sources);
						if (transferFlow.labels.length === 0) return <PanelEmpty />;

						return (
							<BarChart
								labels={transferFlow.labels}
								series={transferFlow.series}
								height={300}
								ariaLabel="Bar chart of firearms received and disposed per month"
							/>
						);
					}}
				</StreamedPanel>
				<StreamedPanel
					title="By firearm type"
					subtitle="All recorded transfers"
					colClasses="col-lg-4"
					data={{ transfers }}
					fallback={<ChartSkeleton variant="ring" height={300} />}
				>
					{(sources) => {
						const { transfersByType } = statsOf(sources);
						if (transfersByType.values.length === 0) return <PanelEmpty />;

						return (
							<DoughnutChart
								labels={transfersByType.labels}
								values={transfersByType.values}
								colors={transfersByType.colors}
								height={300}
								ariaLabel={`Transfers by firearm type: ${transfersByType.labels
									.map((l, i) => `${l} ${transfersByType.values[i]}`)
									.join(", ")}`}
							/>
						);
					}}
				</StreamedPanel>
			</div>
			<div className="row">
				<StreamedPanel
					title="Recent transfers"
					subtitle="Latest six by receipt date"
					colClasses="col-lg-8"
					data={{ transfers }}
					fallback={<ListSkeleton rows={6} />}
				>
					{(sources) => {
						const { recentTransfers } = statsOf(sources);
						if (recentTransfers.length === 0) return <PanelEmpty />;

						return <RecentTransfers transfers={recentTransfers} />;
					}}
				</StreamedPanel>
				<StreamedPanel
					title="Inventory watch"
					subtitle="Tracked items, lowest stock first"
					colClasses="col-lg-4"
					data={{ catalog: products }}
					fallback={<ListSkeleton rows={6} />}
				>
					{(sources) => {
						const { inventoryWatch } = statsOf(sources);
						if (inventoryWatch.length === 0) return <PanelEmpty />;

						return <InventoryWatch items={inventoryWatch} />;
					}}
				</StreamedPanel>
			</div>
			<div className="row">
				<StreamedPanel
					title="Service requests"
					subtitle="Latest six, unread first in bold"
					colClasses="col-lg-6"
					data={{ requests }}
					fallback={<ListSkeleton rows={6} />}
				>
					{(sources) => {
						const { recentRequests } = statsOf(sources);
						if (recentRequests.length === 0) return <PanelEmpty />;

						return <RecentRequests requests={recentRequests} />;
					}}
				</StreamedPanel>
				<StreamedPanel
					title="Service reviews"
					subtitle="Latest six"
					colClasses="col-lg-6"
					data={{ reviews }}
					fallback={<ListSkeleton rows={6} />}
				>
					{(sources) => {
						const { recentReviews } = statsOf(sources);
						if (recentReviews.length === 0) return <PanelEmpty />;

						return <RecentComments comments={recentReviews} />;
					}}
				</StreamedPanel>
			</div>
			<div className="row">
				<StreamedPanel
					title="Firearms law"
					subtitle="Federal filings and the trade press, refreshed every half hour"
					colClasses="col-12"
					data={news}
					fallback={<ListSkeleton rows={6} />}
				>
					{(res) => {
						if ((res?.items || []).length === 0) return <PanelEmpty />;

						return (
							<NewsFeed items={res.items} unavailable={res.unavailable || []} />
						);
					}}
				</StreamedPanel>
			</div>
		</div>
	);
};

export default NFAAdminHome;
