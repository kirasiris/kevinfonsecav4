import { Suspense } from "react";
import { redirect } from "next/navigation";
import Globalcontent from "@/layout/content";
import Loading from "@/app/blog/loading";
import VerifyTwoFactorAuthenticationForm from "@/forms/auth/verifytwofactorauthform";
import { buildMetadata } from "@/helpers/metadata";
import { getGlobalData } from "@/helpers/globalData";
import ErrorPage from "@/layout/errorpage";

export async function generateMetadata({ params }) {
	const awtdParams = await params;
	const { auth, settings } = await getGlobalData();

	return buildMetadata({
		title: `${settings?.data?.title} - Verify 2FA`,
		description: "Verify your 2FA",
		favicon: settings?.data?.favicon?.location?.secure_location,
		postImage: settings.data.showcase_image?.location?.secure_location,
		imageWidth: "",
		imageHeight: "",
		videoWidth: "",
		videoHeight: "",
		card: "summary",
		robots: "",
		category: "",
		url: `/auth/verifytwofactorauth/${awtdParams.userid}`,
		author: "",
		createdAt: "",
		updatedAt: "",
		locales: "",
		posType: "page",
	});
}

const VerifyTwoFactorAuthentication = async ({ params, searchParams }) => {
	const awtdParams = await params;

	const { auth, settings } = await getGlobalData();

	// Redirect if user is not logged in
	(auth?.error?.statusCode === 401 || !auth?.data?.isOnline) &&
		redirect(`/auth/login`);

	return (
		<>
			<style>
				{`
					footer: {
						margin-top: 0px !important;
					}
				`}
			</style>
			{settings?.data?.maintenance === false ? (
				<Suspense fallback={<Loading />}>
					<div
						className="container align-content-center container"
						style={{
							height: "100vh",
						}}
					>
						<div className="row">
							<Globalcontent containerClasses="col-lg-12">
								<div className="card">
									<div className="card-header">
										Please&nbsp;enter&nbsp;the&nbsp;2FA&nbsp;token&nbsp;given&nbsp;to&nbsp;you&nbsp;by&nbsp;your&nbsp;Authenticator&nbsp;app
									</div>
									<div className="card-body">
										<VerifyTwoFactorAuthenticationForm auth={auth} />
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

export default VerifyTwoFactorAuthentication;
