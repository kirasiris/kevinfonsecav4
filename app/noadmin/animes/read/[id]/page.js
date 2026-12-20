import { Suspense } from "react";
import Image from "next/image";
import { notFound } from "next/navigation";
import { fetchurl, getAuthTokenOnServer } from "@/helpers/setTokenOnServer";
import ParseHtml from "@/layout/parseHtml";
import { getGlobalData } from "@/helpers/globalData";
import ChaptersMediaManager from "@/components/noadmin/animes/chaptersmediamanager";
import { FileManagerSkeleton } from "@/components/global/filemanagerskeletons";

async function getAnime(params) {
	const res = await fetchurl(`/global/playlists${params}`, "GET", "no-cache");
	if (!res.success) notFound();
	return res;
}

async function getChapters(params) {
	const res = await fetchurl(`/global/videos${params}`, "GET", "no-cache");
	return res;
}

const ReadAnime = async ({ params, searchParams }) => {
	const awtdParams = await params;
	const awtdSearchParams = await searchParams;

	const token = await getAuthTokenOnServer();
	const { auth } = await getGlobalData();

	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "orderingNumber";

	const anime = await getAnime(`/${awtdParams.id}`);
	const chapters = getChapters(
		`?resourceId=${anime?.data?._id}&page=${page}&limit=${limit}&sort=${sort}`,
	);

	return (
		<div className="container-fluid px-0">
			<div className="row">
				<div className="col-lg-10">
					<div className="card rounded-0 mb-1">
						<div className="card-header">
							{anime?.data?.title || "Untitled"}
						</div>
						<div className="card-body">
							<ParseHtml text={anime?.data?.text} />
						</div>
					</div>
					<Suspense
						key={new URLSearchParams(awtdSearchParams).toString()}
						fallback={<FileManagerSkeleton manager="chapters" rows={limit} />}
					>
						<ChaptersMediaManager
							auth={auth}
							token={token}
							object={anime?.data}
							objects={chapters}
							searchParams={awtdSearchParams}
						/>
					</Suspense>
				</div>
				<div className="col-xl-2 col-lg-2 col-md-2 col-sm-12 col-xs-12 d-none d-sm-none d-md-none d-lg-block dm-xl-block">
					<figure className="mb-3 bg-dark">
						<Image
							className="img-fluid p-3"
							src={
								anime?.data?.files?.avatar?.location?.secure_location ||
								`https://source.unsplash.com/random/260x370`
							}
							alt={`${anime?.data?.files?.avatar?.location?.filename}'s featured image`}
							width={440}
							height={570}
							priority
						/>
					</figure>
				</div>
			</div>
		</div>
	);
};

export default ReadAnime;
