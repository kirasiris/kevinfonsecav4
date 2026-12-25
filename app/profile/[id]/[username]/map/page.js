import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { fetchurl, getUserOnServer } from "@/helpers/setTokenOnServer";
import Loading from "@/app/profile/loading";
import Jumbotron from "@/components/profile/jumbotron";
import GlobeMap from "@/components/profile/globemap";
import Sidebar from "@/components/profile/sidebar";
import Globalcontent from "@/layout/content";
import ErrorPage from "@/layout/errorpage";
import { buildMetadata } from "@/helpers/metadata";
import { getGlobalData } from "@/helpers/globalData";

async function getProfile(params) {
	const res = await fetchurl(`/global/users${params}`, "GET", "no-cache");
	if (!res.success) notFound();
	return res;
}

async function getPosts(params) {
	const res = await fetchurl(`/global/posts${params}`, "GET", "no-cache");
	return res;
}

export async function generateMetadata({ params }) {
	const awtdParams = await params;
	const { settings } = await getGlobalData();
	const profile = await getProfile(`/${awtdParams.id}`);

	return buildMetadata({
		title: `${settings?.data?.title} - ${profile.data.username}`,
		description: profile.data.bio,
		favicon: settings?.data?.favicon?.location?.secure_location,
		postImage:
			profile.data?.files?.avatar?.location?.secure_location ||
			`https://picsum.photos/416/416?blur`,
		imageWidth: "416",
		imageHeight: "416",
		videoWidth: "",
		videoHeight: "",
		card: "summary",
		robots: "",
		category: "",
		url: `/profile/${profile.data._id}/${profile.data.username}`,
		author: profile.data.name,
		createdAt: profile.data.createdAt,
		updatedAt: profile.data.updatedAt,
		locales: "",
		posType: "user",
	});
}

const ProfileMapIndex = async ({ params, searchParams }) => {
	const awtdParams = await params;
	const awtdSearchParams = await searchParams;
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 50;
	const sort = awtdSearchParams.sort || "-publishedAt";

	const { settings } = await getGlobalData();

	const auth = await getUserOnServer();

	const profile = await getProfile(`/${awtdParams.id}`);

	const posts = await getPosts(
		`?user=${awtdParams.id}&page=${page}&limit=${limit}&sort=${sort}&status=published&postType=post&subType=maps`,
	);

	return (
		<>
			{settings?.data?.maintenance === false ? (
				<Suspense fallback={<Loading />}>
					<Jumbotron
						object={profile}
						headerStyle={{
							background: `linear-gradient(to bottom, rgba(0,0,0,0.7) 0%,rgba(0,0,0,0.7) 100%), url(${
								profile.data?.files?.cover?.location.secure_location ||
								`https://befreebucket-for-outputs.s3.amazonaws.com/2023/02/map-image.png`
							})`,
							backgroundPosition: "center",
							backgroundSize: "cover",
						}}
					/>
					<section className="py-5">
						<div className="container">
							<div className="row">
								<Sidebar object={profile} />
								<Globalcontent>
									<div className="card">
										<div className="card-header">
											Addresses entered by {profile.data.username} on his/her
											posts
										</div>
										<div className="card-body p-0">
											<GlobeMap
												objects={posts}
												height="50vh"
												id="globe"
												spin={true}
												clusterRadius={50}
											/>
										</div>
										{auth?.userId !== undefined && (
											<div className="card-footer">
												<Link
													href={{
														pathname: `/profile/${auth?.userId}/${auth?.username}/map`,
														query: {},
													}}
												>
													Check yours!
												</Link>
											</div>
										)}
									</div>
								</Globalcontent>
							</div>
						</div>
					</section>
				</Suspense>
			) : (
				<ErrorPage />
			)}
		</>
	);
};

export default ProfileMapIndex;
