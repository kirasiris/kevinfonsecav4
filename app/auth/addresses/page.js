import { Suspense } from "react";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import Link from "next/link";
import { fetchurl } from "@/helpers/setTokenOnServer";
import { forceQuery, isFailure } from "@/helpers/filemanagerhelpers";
import Sidebar from "@/layout/auth/sidebar";
import Globalcontent from "@/layout/content";
import Loading from "@/app/blog/loading";
import { buildMetadata } from "@/helpers/metadata";
import { getGlobalData } from "@/helpers/globalData";
import ErrorPage from "@/layout/errorpage";
import DeleteAllModal from "@/components/global/deleteallmodal";
import List from "@/components/auth/addresses/list";

async function getAddresses(params) {
	const res = await fetchurl(`/global/addresses${params}`, "GET", "no-cache");
	return res;
}

export async function generateMetadata() {
	const { auth, settings } = await getGlobalData();
	const addresses = await getAddresses(`?user=${auth?.data?._id}`);

	return buildMetadata({
		title: `${settings?.data?.title} - Account Addresses`,
		description: "Manage your addresses",
		favicon: settings?.data?.favicon?.location?.secure_location,
		postImage: settings.data.showcase_image?.location?.secure_location,
		imageWidth: "",
		imageHeight: "",
		videoWidth: "",
		videoHeight: "",
		card: "summary",
		robots: "",
		category: "",
		url: `/auth/addresses`,
		author: "",
		createdAt: "",
		updatedAt: "",
		locales: "",
		posType: "page",
	});
}

const AddressesPage = async ({ params, searchParams }) => {
	const { auth, settings } = await getGlobalData();

	// Redirect if user is not logged in
	(auth?.error?.statusCode === 401 || !auth?.data?.isOnline) &&
		redirect(`/auth/login`);

	const addresses = await getAddresses(`?user=${auth?.data?._id}`);

	const objects = Array.isArray(addresses?.data) ? addresses.data : [];
	const primaryAddress = objects.find((address) => address?.isPrimary === true);

	const removeAddress = async (id, sId, options) => {
		"use server";
		// const rawFormData = {}
		const res = await fetchurl(
			`/protected/addresses/${id}/permanently${forceQuery(options)}`,
			"DELETE",
			"no-cache",
			{},
			undefined,
			false,
			false,
		);

		if (isFailure(res)) return res;

		revalidatePath(`/auth/addresses`);

		return res;
	};

	const removeAllAddresses = async () => {
		"use server";
		// const rawFormData = {}
		const res = await fetchurl(
			`/protected/addresses/deleteall/permanently`,
			"DELETE",
			"no-cache",
			{},
			undefined,
			false,
			false,
		);

		if (isFailure(res)) return res;

		revalidatePath(`/auth/addresses`);

		return res;
	};

	const setPrimaryAddress = async (id) => {
		"use server";
		// const rawFormData = {}
		await fetchurl(
			`/protected/addresses/${id}/primary`,
			"PUT",
			"no-cache",
			{},
			undefined,
			false,
			false,
		);

		redirect(`/auth/profile`);
	};

	return (
		<>
			{settings?.data?.maintenance === false ? (
				<Suspense fallback={<Loading />}>
					<div className="container my-4">
						<div className="row">
							<Sidebar />
							<Globalcontent>
								<div className="card">
									<div className="card-header">
										<div className="float-start">
											<div className="d-flex align-items-center my-2">
												Manage&nbsp;Addresses
											</div>
										</div>
										<div className="float-end my-1">
											<div className="btn-group">
												<Link
													href={{
														pathname: `/auth/addresses/create`,
														query: {},
													}}
													className="btn btn-primary btn-sm"
												>
													Add&nbsp;Address
												</Link>
												<DeleteAllModal
													action={removeAllAddresses}
													classList="btn-danger"
													text="Delete&nbsp;all"
													message="Every address on your account will be deleted permanently."
													disabled={objects.length === 0}
													allowForce={false}
												/>
											</div>
										</div>
									</div>
									<div className="card-body">
										<label htmlFor="address" className="form-label">
											Primary&nbsp;Address
										</label>
										<input
											id="address"
											name="address"
											defaultValue={primaryAddress?.address || ""}
											type="text"
											className="form-control mb-3"
											disabled
											placeholder={
												objects.length === 0
													? "You have no addresses yet"
													: "None of your addresses is primary yet"
											}
										/>
										<List
											objects={objects}
											handleIsPrimary={setPrimaryAddress}
											handleRemoveAddress={removeAddress}
										/>
									</div>
								</div>
							</Globalcontent>
						</div>
					</div>
				</Suspense>
			) : (
				<ErrorPage />
			)}
		</>
	);
};

export default AddressesPage;
