import { notFound } from "next/navigation";
import { fetchurl } from "@/helpers/setTokenOnServer";
import AdminStatusesMenu from "@/components/global/globalstatusesmenu";
import UpdateQRCodeForm from "@/forms/noadmin/qrcodes/updateqrcodeform";
import List from "@/components/noadmin/qrcodes/list";

async function getQRCode(params) {
	const res = await fetchurl(`/global/qrcodes${params}`, "GET", "no-cache");
	if (!res?.success) notFound();
	return res;
}

async function getQRCodes(params) {
	const res = await fetchurl(`/global/qrcodes${params}`, "GET", "no-cache");
	return res instanceof Error ? { status: "error", message: res.message } : res;
}

const UpdateQRCode = async ({ params, searchParams }) => {
	const awtdParams = await params;
	const awtdSearchParams = await searchParams;
	const page = awtdSearchParams.page || 1;
	const limit = awtdSearchParams.limit || 10;
	const sort = awtdSearchParams.sort || "-createdAt";

	const [qrcode, qrcodes] = await Promise.all([
		getQRCode(`/${awtdParams.id}`),
		getQRCodes(`?page=${page}&limit=${limit}&sort=${sort}`),
	]);

	return (
		<div className="container-fluid px-0">
			<AdminStatusesMenu
				allLink="/noadmin/qrcodes"
				publishedLink="/noadmin/qrcodes/published"
				draftLink="/noadmin/qrcodes/draft"
				scheduledLink="/noadmin/qrcodes/scheduled"
				trashedLink="/noadmin/qrcodes/trashed"
				filledLink=""
				categoriesLink=""
				categoryType=""
				pendingLink=""
				fbiDeniedLink=""
				acquiredLink=""
				disposedLink=""
				activatedLink=""
				disactivatedLink=""
			/>
			<div className="row">
				<div className="col">
					<UpdateQRCodeForm
						currentpage={`/noadmin/qrcodes?page=${page}&limit=${limit}&sort=${sort}`}
						object={qrcode}
					/>
				</div>
				<div className="col-lg-10">
					<div className="card rounded-0">
						<List
							allLink="/noadmin/qrcodes"
							pageText="QR Codes"
							addLink=""
							searchOn="/noadmin/qrcodes"
							searchedKeyword=""
							objects={qrcodes}
							searchParams={awtdSearchParams}
							statusFilter=""
						/>
					</div>
				</div>
			</div>
		</div>
	);
};

export default UpdateQRCode;
