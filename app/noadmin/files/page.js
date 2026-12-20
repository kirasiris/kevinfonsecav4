import { Suspense } from "react";
import { fetchurl, getAuthTokenOnServer } from "@/helpers/setTokenOnServer";
import { getGlobalData } from "@/helpers/globalData";
import FilesManager from "@/components/noadmin/files/filesmanager";
import { FileManagerSkeleton } from "@/components/global/filemanagerskeletons";

async function getFiles(params) {
	const res = await fetchurl(`/global/files${params}`, "GET", "no-cache");
	return res;
}

const AdminFilesIndex = async ({ params, searchParams }) => {
	const awtdSearchParams = await searchParams;
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 32;
	const sort = awtdSearchParams.sort || "-createdAt";

	const token = await getAuthTokenOnServer();
	const { auth } = await getGlobalData();

	const files = getFiles(`?page=${page}&limit=${limit}&sort=${sort}`);

	return (
		<div className="container-fluid px-0">
			<div className="row">
				<div className="col-lg-12">
					<Suspense
						key={new URLSearchParams(awtdSearchParams).toString()}
						fallback={<FileManagerSkeleton manager="files" rows={limit} />}
					>
						<FilesManager
							auth={auth}
							token={token}
							onModel="Blog"
							allLink="/noadmin/files"
							pageText="Files"
							searchOn="/noadmin/files"
							objects={files}
							searchParams={awtdSearchParams}
						/>
					</Suspense>
				</div>
			</div>
		</div>
	);
};

export default AdminFilesIndex;
