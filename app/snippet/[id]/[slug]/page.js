import { Suspense } from "react";
import { notFound } from "next/navigation";
import Header from "@/layout/header";
import Loading from "@/app/blog/loading";
import { fetchurl } from "@/helpers/setTokenOnServer";
import Globalcontent from "@/layout/content";
import ErrorPage from "@/layout/errorpage";
import LiveCode from "@/components/noadmin/snippets/livecode";
import { buildMetadata } from "@/helpers/metadata";
import { getGlobalData } from "@/helpers/globalData";

async function getSnippet(params) {
	const res = await fetchurl(`/global/snippets${params}`, "GET", "no-cache");
	if (!res.success) notFound();
	return res;
}

export async function generateMetadata({ params }) {
	const awtdParams = await params;
	const { settings } = await getGlobalData();
	const getSnippetsData = getSnippet(`/${awtdParams.id}`);
	const snippet = await getSnippetsData;

	return buildMetadata({
		title: `${settings?.data?.title} - ${snippet.data.title}`,
		description: snippet.data.excerpt || snippet.data.text,
		favicon: settings?.data?.favicon?.location?.secure_location,
		postImage: settings.data.showcase_image?.location?.secure_location,
		imageWidth: "",
		imageHeight: "",
		videoWidth: "",
		videoHeight: "",
		card: "summary",
		robots: "",
		category: "",
		url: `/snippet/${snippet.data._id}/${snippet.data.slug}`,
		author: snippet.data.user.name,
		createdAt: snippet.data.createdAt,
		updatedAt: snippet.data.updatedAt,
		locales: "",
		posType: "snippet",
	});
}

const SnippetRead = async ({ params, searchParams }) => {
	const awtdParams = await params;
	const awtdSearchParams = await searchParams;

	const { settings } = await getGlobalData();


	const getSnippetsData = getSnippet(`/${awtdParams.id}`);

	const [snippet] = await Promise.all([getSnippetsData]);

	return (
		<>
			<style>
				{`	.code-previewer {
						height: 0%;
					}`}
			</style>
			{settings?.data?.maintenance === false ? (
				<Suspense fallback={<Loading />}>
					<Header title={snippet.data.title} />
					<section className="py-5">
						<div className="container">
							{snippet.data.status === "published" ||
							awtdSearchParams.isAdmin === "true" ? (
								<div className="row">
									<Globalcontent containerClasses={`col-lg-12`}>
										<LiveCode
											object={snippet?.data}
											title={snippet?.data?.title}
											MyHtml={snippet?.data?.code?.html}
											MyCss={snippet?.data?.code?.css}
											MyJs={snippet?.data?.code?.javascript}
											hasId={true}
											positionFixed={false}
											isFull={false}
										/>
									</Globalcontent>
								</div>
							) : (
								<p>Not visible</p>
							)}
						</div>
					</section>
				</Suspense>
			) : (
				<ErrorPage />
			)}
		</>
	);
};

export default SnippetRead;
