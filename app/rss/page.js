import Link from "next/link";
import { MdRssFeed } from "react-icons/md";
import Header from "@/layout/header";
import ErrorPage from "@/layout/errorpage";
import { buildMetadata } from "@/helpers/metadata";
import { getGlobalData } from "@/helpers/globalData";

export async function generateMetadata() {
	const { settings } = await getGlobalData();

	return buildMetadata({
		title: `${settings?.data?.title} - RSS`,
		description:
			"You can easily exports my articles without having to use an API!",
		favicon: settings?.data?.favicon?.location?.secure_location,
		postImage: settings.data.showcase_image?.location?.secure_location,
		imageWidth: "",
		imageHeight: "",
		videoWidth: "",
		videoHeight: "",
		card: "summary",
		robots: "",
		category: "",
		url: `/rss`,
		author: "",
		createdAt: "",
		updatedAt: "",
		locales: "",
		posType: "page",
	});
}

const RSSIndex = async ({ params, searchParams }) => {
	const { settings } = await getGlobalData();

	return (
		<>
			{settings?.data?.maintenance === false ? (
				<>
					<Header
						title="Welcome to my RSS Feeds"
						description="You can easily exports my articles without having to use an API!"
					/>
					<section className="py-5">
						<div className="container">
							<div className="row">
								<div className="col-lg-6">
									<div className="card mb-3">
										<div className="card-header">Blogs</div>
										<ul className="list-group list-group-flush">
											<li className="list-group-item">
												Sitemap:&nbsp;
												<Link
													href={{
														pathname: `${process.env.NEXT_PUBLIC_WEBSITE_URL}/blog/sitemap.xml`,
														query: {},
													}}
													className="btn btn-outline-secondary btn-sm"
													rel="noreferrer"
													target="_blank"
												>
													<MdRssFeed color="#ee802f" size="25px" />
												</Link>
											</li>
											<li className="list-group-item">
												Feed:&nbsp;
												<Link
													href={{
														pathname: `${process.env.NEXT_PUBLIC_WEBSITE_URL}/blog/feed.xml`,
														query: {},
													}}
													className="btn btn-outline-secondary btn-sm"
													rel="noreferrer"
													target="_blank"
												>
													<MdRssFeed color="#ee802f" size="25px" />
												</Link>
											</li>
										</ul>
									</div>
								</div>
								<div className="col-lg-6">
									<div className="card mb-3">
										<div className="card-header">Forums</div>
										<ul className="list-group list-group-flush">
											<li className="list-group-item">
												Sitemap:&nbsp;
												<Link
													href={{
														pathname: `${process.env.NEXT_PUBLIC_WEBSITE_URL}/forum/sitemap.xml`,
														query: {},
													}}
													className="btn btn-outline-secondary btn-sm"
													rel="noreferrer"
													target="_blank"
												>
													<MdRssFeed color="#ee802f" size="25px" />
												</Link>
											</li>
											<li className="list-group-item">
												Feed:&nbsp;
												<Link
													href={{
														pathname: `${process.env.NEXT_PUBLIC_WEBSITE_URL}/forum/feed.xml`,
														query: {},
													}}
													className="btn btn-outline-secondary btn-sm"
													rel="noreferrer"
													target="_blank"
												>
													<MdRssFeed color="#ee802f" size="25px" />
												</Link>
											</li>
										</ul>
									</div>
								</div>
							</div>
						</div>
					</section>
				</>
			) : (
				<ErrorPage />
			)}
		</>
	);
};

export default RSSIndex;
