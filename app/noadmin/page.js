import BarChart from "@/components/noadmin/dashboard/barchart";
import LineChart from "@/components/noadmin/dashboard/linechart";
import DoughnutChart from "@/components/noadmin/dashboard/doughnutchart";
import RecentBlogs from "@/components/noadmin/dashboard/recentblogs";
import RecentComments from "@/components/noadmin/dashboard/recentcomments";
import RecentActivity from "@/components/noadmin/dashboard/recentactivity";
import UpcomingEvents from "@/components/noadmin/dashboard/upcomingevents";
import MostCommented from "@/components/noadmin/dashboard/mostcommented";
import RankedList from "@/components/noadmin/dashboard/rankedlist";
import FileTypes from "@/components/noadmin/dashboard/filetypes";
import NewsFeed from "@/components/noadmin/dashboard/newsfeed";
import { PanelEmpty } from "@/components/noadmin/dashboard/panel";
import {
	Streamed,
	StreamedCard,
	StreamedPanel,
} from "@/components/noadmin/dashboard/streamed";
import {
	ChartSkeleton,
	FormSkeleton,
	ListSkeleton,
	SubtextSkeleton,
} from "@/components/noadmin/dashboard/skeletons";
import Header from "@/layout/header";
import {
	fetchurl,
	getAuthTokenOnServer,
	getUserOnServer,
} from "@/helpers/setTokenOnServer";
import {
	COLORS,
	buildDashboard,
	formatBytes,
	getItems,
	getTotal,
	isPublished,
} from "@/helpers/dashboard/dashboardstats";
import CreateQuickDraftBlogForm from "@/forms/noadmin/dashboard/quickdraftform";
import DueItems from "@/components/noadmin/dashboard/dueitems";
import { getDashboardNews } from "@/helpers/newsfeed";

const ALL = `limit=500`;
const COUNT_ONLY = `limit=1`;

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

const getPrivate = (resource, params = "") =>
	getApi(`/noadmin/${resource}${params}`);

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
	buildDashboard(
		Object.fromEntries(
			Object.entries(sources).map(([key, res]) => [key, getItems(res)]),
		),
	);

const AdminHome = async ({ params, searchParams }) => {
	const token = getAuthTokenOnServer();
	const auth = getUserOnServer();
	const blogs = getGlobal("blogs", `?${ALL}&postType=blog`);
	const themes = getGlobal("themes", `?${ALL}&postType=theme`);
	const comments = getGlobal("comments", `?${ALL}&postType=comment`);
	const categories = getGlobal("categories", `?${ALL}`);
	const activeusers = getGlobal("users", `?${ALL}&isEmailConfirmed=true`);
	const inactiveusers = getGlobal("users", `?${ALL}&isEmailConfirmed=false`);
	const files = getGlobal("files", `?${ALL}`);
	const quotes = getGlobal("quotes", `?${ALL}`);
	const events = getGlobal(
		"events",
		`?${ALL}&postType=appointment&status=scheduled`,
	);
	const dueitems = getPrivate("maintenanceops/scheduler", `?${ALL}`);
	const activities = getGlobal("activities", `?${ALL}`);
	const logs = getGlobal("logs", `?${ALL}`);
	const failLogs = getGlobal("logs", `?status=fail&${COUNT_ONLY}`);
	const errorLogs = getGlobal("logs", `?status=error&${COUNT_ONLY}`);
	// This dashboard runs the site, so it reads the technology half of the
	// feeds; the firearms law half belongs on /nfabusiness
	const news = getNews(["Technology"]);

	const publishedText = (res) =>
		loaded(res, `${getItems(res).filter(isPublished).length} published`);

	return (
		<div className="container-fluid px-0">
			<Header
				title={`Welcome back!, Root`}
				description="This is the place where you have the full control of your website. Feel free to play with it as you like!"
			/>
			<div className="row">
				<StreamedCard
					colClass="col-lg-3"
					title="Blogs"
					data={blogs}
					text={(res) => getTotal(res) || `0`}
					subtext={(res) => {
						const stats = statsOf({ blogs: res });
						return loaded(
							res,
							`${stats.blogsPublished} published · ${stats.blogsDrafts} drafts`,
						);
					}}
					myLink="/noadmin/blogs"
					myQuery={listQuery}
				/>
				<StreamedCard
					colClass="col-lg-3"
					title="Themes"
					data={themes}
					text={(res) => getTotal(res) || `0`}
					subtext={publishedText}
					myLink="/noadmin/themes"
					myQuery={listQuery}
				/>
				<StreamedCard
					colClass="col-lg-3"
					title="Comments"
					data={comments}
					text={(res) => getTotal(res) || `0`}
					subtext={(res) =>
						loaded(
							res,
							`${statsOf({ comments: res }).commentsLast30Days} in the last 30 days`,
						)
					}
					myLink="/noadmin/comments"
					myQuery={listQuery}
				/>
				<StreamedCard
					colClass="col-lg-3"
					title="Categories"
					data={categories}
					text={(res) => getTotal(res) || `0`}
					subtext={(res) =>
						loaded(
							res,
							`${statsOf({ categories: res }).categoriesByType.labels.length} category types`,
						)
					}
					myLink="/noadmin/categories"
					myQuery={listQuery}
				/>
			</div>
			<div className="row">
				<StreamedCard
					colClass="col-lg-4"
					title="Active Users"
					data={activeusers}
					text={(res) => getTotal(res) || `0`}
					myLink="/noadmin/users"
					myQuery={listQuery}
				/>
				<StreamedCard
					colClass="col-lg-4"
					title="Inactive Users"
					data={inactiveusers}
					text={(res) => getTotal(res) || `0`}
					myLink="/noadmin/users"
					myQuery={listQuery}
				/>
				<StreamedCard
					colClass="col-lg-4"
					title="Appointments"
					data={events}
					text={(res) => getTotal(res) || `0`}
					subtext={(res) =>
						loaded(
							res,
							`${statsOf({ events: res }).upcomingEventCount} upcoming`,
						)
					}
					myLink="/noadmin/events"
					myQuery={listQuery}
				/>
				<StreamedCard
					colClass="col-lg-12"
					title="Files"
					data={files}
					text={(res) => getTotal(res) || `0`}
					subtext={(res) =>
						loaded(
							res,
							`${formatBytes(statsOf({ files: res }).totalFileBytes)} stored`,
						)
					}
					myLink="/noadmin/files"
					myQuery={listQuery}
				/>
			</div>
			<div className="row">
				<StreamedCard
					colClass="col-6 col-md-6"
					textClass="display-6"
					title="Activities"
					data={activities}
					text={(res) => getTotal(res) || `0`}
					subtext={(res) =>
						loaded(
							res,
							`${statsOf({ activities: res }).activitiesLast7Days} in the last 7 days`,
						)
					}
					myLink="#!"
					myQuery={listQuery}
				/>
				<StreamedCard
					colClass="col-6 col-md-6"
					textClass="display-6"
					title="Logs"
					data={{ logs, errorLogs }}
					text={(res) => (getTotal(res.logs) || 0).toLocaleString()}
					subtext={(res) =>
						loaded(
							res.errorLogs,
							`${getTotal(res.errorLogs).toLocaleString()} server errors`,
						)
					}
					myLink="/noadmin/logs"
					myQuery={listQuery}
				/>
			</div>
			<div className="row">
				<div className="col-lg-8 mb-3">
					<div className="card h-100">
						<div className="card-header">
							At a Glance
							<small className="d-block text-body-secondary">
								New items created per month, last 12 months
							</small>
						</div>
						<div className="card-body">
							<Streamed
								data={{ blogs, comments, files }}
								fallback={<ChartSkeleton variant="bars" height={320} />}
							>
								{(sources) => {
									const { activity } = statsOf(sources);
									const activityTotal = activity.series
										.flatMap((s) => s.data)
										.reduce((a, b) => a + b, 0);

									return activityTotal === 0 ? (
										<p className="text-body-secondary small text-center py-5 mb-0">
											No activity in the last 12 months.
										</p>
									) : (
										<BarChart
											labels={activity.labels}
											series={activity.series}
											stacked
											height={320}
											ariaLabel="Stacked bar chart of blogs, comments, songs and videos, and files created per month over the last 12 months"
										/>
									);
								}}
							</Streamed>
						</div>
					</div>
				</div>
				<StreamedPanel
					title="Blog status"
					subtitle="Published vs. drafts"
					colClasses="col-lg-4"
					data={{ blogs }}
					fallback={<ChartSkeleton variant="ring" height={320} />}
				>
					{(sources) => {
						const { blogStatus } = statsOf(sources);
						if (blogStatus.values.length === 0) return <PanelEmpty />;

						return (
							<DoughnutChart
								labels={blogStatus.labels}
								values={blogStatus.values}
								colors={blogStatus.colors}
								height={320}
								ariaLabel={`Blog status: ${blogStatus.labels
									.map((l, i) => `${l} ${blogStatus.values[i]}`)
									.join(", ")}`}
							/>
						);
					}}
				</StreamedPanel>
			</div>
			<div className="row">
				<StreamedPanel
					title="Content growth"
					subtitle="Running total since the first upload"
					data={{ blogs, themes, files }}
					fallback={<ChartSkeleton variant="line" height={300} />}
				>
					{(sources) => {
						const { growth } = statsOf(sources);
						if (growth.labels.length === 0) return <PanelEmpty />;

						return (
							<LineChart
								labels={growth.labels}
								series={growth.series}
								height={300}
								ariaLabel="Line chart of cumulative blogs, files, and songs and videos over time"
							/>
						);
					}}
				</StreamedPanel>
				<StreamedPanel
					title="Blogs per category"
					subtitle="Top categories by number of blogs"
					data={{ blogs }}
					fallback={<ChartSkeleton variant="rows" height={300} />}
				>
					{(sources) => {
						const { blogsByCategory } = statsOf(sources);
						if (blogsByCategory.labels.length === 0) return <PanelEmpty />;

						return (
							<BarChart
								labels={blogsByCategory.labels}
								series={blogsByCategory.series}
								horizontal
								height={300}
								ariaLabel={`Blogs per category: ${blogsByCategory.labels
									.map((l, i) => `${l} ${blogsByCategory.series[0].data[i]}`)
									.join(", ")}`}
							/>
						);
					}}
				</StreamedPanel>
			</div>
			<div className="row">
				<StreamedPanel
					title="Content status"
					subtitle="Published, drafts and trash across every content type"
					colClasses="col-lg-8"
					data={{ blogs, themes, events, quotes }}
					fallback={<ChartSkeleton variant="rows" height={320} />}
				>
					{(sources) => {
						const { contentStatus } = statsOf(sources);
						if (contentStatus.labels.length === 0) return <PanelEmpty />;

						return (
							<BarChart
								labels={contentStatus.labels}
								series={contentStatus.series}
								stacked
								horizontal
								height={320}
								ariaLabel={`Content status: ${contentStatus.labels
									.map(
										(l, i) =>
											`${l} ${contentStatus.series
												.map((s) => `${s.data[i]} ${s.label.toLowerCase()}`)
												.join(", ")}`,
									)
									.join("; ")}`}
							/>
						);
					}}
				</StreamedPanel>
				<StreamedPanel
					title="Activity by resource"
					subtitle="What the latest actions touched"
					colClasses="col-lg-4"
					data={{ activities }}
					fallback={<ChartSkeleton variant="ring" height={320} />}
				>
					{(sources) => {
						const { activityByModel } = statsOf(sources);
						if (activityByModel.values.length === 0) return <PanelEmpty />;

						return (
							<DoughnutChart
								labels={activityByModel.labels}
								values={activityByModel.values}
								colors={activityByModel.colors}
								height={320}
								ariaLabel={`Activity by resource: ${activityByModel.labels
									.map((l, i) => `${l} ${activityByModel.values[i]}`)
									.join(", ")}`}
							/>
						);
					}}
				</StreamedPanel>
			</div>
			<div className="row">
				<StreamedPanel
					title="Files by type"
					subtitle="Uploads grouped by format"
					colClasses="col-md-6 col-xl-4"
					data={{ files }}
					fallback={
						<>
							<ChartSkeleton variant="ring" height={220} />
							<ListSkeleton rows={3} />
						</>
					}
				>
					{(sources) => {
						const { filesByType } = statsOf(sources);
						if (filesByType.values.length === 0) return <PanelEmpty />;

						return (
							<>
								<DoughnutChart
									labels={filesByType.labels}
									values={filesByType.values}
									colors={filesByType.colors}
									height={220}
									ariaLabel={`Files by type: ${filesByType.labels
										.map((l, i) => `${l} ${filesByType.values[i]}`)
										.join(", ")}`}
								/>
								<FileTypes rows={filesByType.breakdown} />
							</>
						);
					}}
				</StreamedPanel>
				<StreamedPanel
					title="Categories by type"
					subtitle="What each category is used for"
					colClasses="col-md-6 col-xl-4"
					data={{ categories }}
					fallback={<ChartSkeleton variant="bars" height={340} />}
				>
					{(sources) => {
						const { categoriesByType } = statsOf(sources);
						if (categoriesByType.labels.length === 0) return <PanelEmpty />;

						return (
							<BarChart
								labels={categoriesByType.labels}
								series={categoriesByType.series}
								height={340}
								ariaLabel={`Categories by type: ${categoriesByType.labels
									.map((l, i) => `${l} ${categoriesByType.series[0].data[i]}`)
									.join(", ")}`}
							/>
						);
					}}
				</StreamedPanel>
				<StreamedPanel
					title="Most commented"
					subtitle="Posts with the most discussion"
					colClasses="col-xl-4"
					data={{ comments }}
					fallback={<ListSkeleton rows={5} />}
				>
					{(sources) => {
						const { mostCommented } = statsOf(sources);
						if (mostCommented.length === 0) return <PanelEmpty />;

						return <MostCommented items={mostCommented} />;
					}}
				</StreamedPanel>
			</div>
			<div className="row">
				<StreamedPanel
					title="Log health"
					subtitle="All-time failures vs. server errors"
					colClasses="col-md-6 col-xl-4"
					data={{ failLogs, errorLogs }}
					fallback={<ChartSkeleton variant="ring" height={260} />}
				>
					{(res) => {
						const logStatus = {
							labels: ["Fail (4xx)", "Error (5xx)"],
							values: [getTotal(res.failLogs), getTotal(res.errorLogs)],
							colors: [COLORS.silver, COLORS.dark],
						};
						const logStatusTotal = logStatus.values[0] + logStatus.values[1];
						if (logStatusTotal === 0) return <PanelEmpty />;

						return (
							<DoughnutChart
								labels={logStatus.labels}
								values={logStatus.values}
								colors={logStatus.colors}
								height={260}
								ariaLabel={`Log health: ${logStatus.labels
									.map((l, i) => `${l} ${logStatus.values[i]}`)
									.join(", ")}`}
							/>
						);
					}}
				</StreamedPanel>
				<StreamedPanel
					title="Top log messages"
					subtitle="Most frequent in the latest 500 entries"
					colClasses="col-md-6 col-xl-4"
					data={{ logs }}
					fallback={<ListSkeleton rows={6} />}
				>
					{(sources) => {
						const { topLogMessages } = statsOf(sources);
						if (topLogMessages.length === 0) return <PanelEmpty />;

						return (
							<RankedList
								items={topLogMessages}
								singular="entry"
								plural="entries"
								barClass="bg-secondary"
							/>
						);
					}}
				</StreamedPanel>
				<StreamedPanel
					title="Upcoming events"
					subtitle="Next five, excluding trash"
					colClasses="col-xl-4"
					data={{ events }}
					fallback={<ListSkeleton rows={5} />}
				>
					{(sources) => {
						const { upcomingEvents } = statsOf(sources);
						if (upcomingEvents.length === 0) return <PanelEmpty />;

						return <UpcomingEvents events={upcomingEvents} />;
					}}
				</StreamedPanel>
			</div>
			<div className="row">
				<StreamedPanel
					title="Quick draft"
					subtitle="Create a draft"
					colClasses="col-lg-2"
					data={{ token, auth, categories }}
					fallback={<FormSkeleton />}
				>
					{(res) => (
						<CreateQuickDraftBlogForm
							token={res.token}
							auth={res.auth}
							objects={res.categories}
						/>
					)}
				</StreamedPanel>
				<StreamedPanel
					title="Recent blogs"
					subtitle="Latest six, including drafts"
					colClasses="col-lg-5"
					cardClasses=""
					data={{ blogs }}
					fallback={<ListSkeleton rows={6} />}
				>
					{(sources) => {
						const { recentBlogs } = statsOf(sources);
						if (recentBlogs.length === 0) return <PanelEmpty />;

						return <RecentBlogs blogs={recentBlogs} />;
					}}
				</StreamedPanel>
				<StreamedPanel
					title="Recent comments"
					subtitle="Latest six"
					colClasses="col-lg-5"
					data={{ comments }}
					fallback={<ListSkeleton rows={6} />}
				>
					{(sources) => {
						const { recentComments } = statsOf(sources);
						if (recentComments.length === 0) return <PanelEmpty />;

						return <RecentComments comments={recentComments} />;
					}}
				</StreamedPanel>
			</div>
			<div className="row">
				<StreamedPanel
					title="Scheduled content"
					subtitle={
						<Streamed data={dueitems} fallback={<SubtextSkeleton />}>
							{(res) =>
								loaded(
									res,
									`${(res?.totalDue ?? 0).toLocaleString()} due to publish · ${(res?.totalUpcoming ?? 0).toLocaleString()} upcoming`,
								)
							}
						</Streamed>
					}
					colClasses="col-6"
					data={dueitems}
					fallback={<ListSkeleton rows={5} />}
				>
					{(res) => {
						if (getItems(res).length === 0) return <PanelEmpty />;

						return <DueItems items={getItems(res)} />;
					}}
				</StreamedPanel>
				<StreamedPanel
					title="Recent activity"
					subtitle="Latest eight actions across the site"
					colClasses="col-6"
					data={{ activities }}
					fallback={<ListSkeleton rows={8} />}
				>
					{(sources) => {
						const { recentActivity } = statsOf(sources);
						if (recentActivity.length === 0) return <PanelEmpty />;

						return <RecentActivity items={recentActivity} />;
					}}
				</StreamedPanel>
			</div>
			<div className="row">
				<StreamedPanel
					title="Technology"
					subtitle="Standards, security and the industry press, refreshed every half hour"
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

export default AdminHome;
