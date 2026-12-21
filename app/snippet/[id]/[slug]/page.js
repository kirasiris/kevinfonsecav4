import { Suspense } from "react";
import { notFound } from "next/navigation";
import Header from "@/layout/header";
import { fetchurl } from "@/helpers/setTokenOnServer";
import ParseHtml from "@/layout/parseHtml";
import ErrorPage from "@/layout/errorpage";
import Pen from "@/components/snippet/pen";
import { PenSkeleton } from "@/components/snippet/skeletons";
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

	const description =
		typeof snippet?.data?.text === "string" ? snippet.data.text.trim() : "";

	return (
		<>
			{settings?.data?.maintenance === false ? (
				<Suspense fallback={<PenSkeleton />}>
					<Header
						title={snippet.data.title}
						description="Create and Share HTML code with your Peers!"
					/>
					<section className="py-5">
						<div className="container">
							{snippet.data.status === "published" ||
							awtdSearchParams.isAdmin === "true" ? (
								<>
									<Pen object={snippet?.data} title={snippet?.data?.title} />
									{description !== "" && (
										<div className="card mt-4">
											<div className="card-header">
												About&nbsp;this&nbsp;pen
											</div>
											<div className="card-body">
												<ParseHtml text={description} />
											</div>
										</div>
									)}
								</>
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
