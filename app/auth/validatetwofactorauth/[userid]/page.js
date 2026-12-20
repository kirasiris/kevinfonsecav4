import Globalcontent from "@/layout/content";
import ValidateTwoFactorAuthenticationForm from "@/forms/auth/validatetwofactorauthenticationform";
import { buildMetadata } from "@/helpers/metadata";
import { getGlobalData } from "@/helpers/globalData";
import ErrorPage from "@/layout/errorpage";

export async function generateMetadata({ params }) {
	const awtdParams = await params;
	const { settings } = await getGlobalData();

	return buildMetadata({
		title: `${settings?.data?.title} - Validate 2FA`,
		description: "Validate your 2FA",
		favicon: settings?.data?.favicon?.location?.secure_location,
		postImage: settings.data.showcase_image?.location?.secure_location,
		imageWidth: "",
		imageHeight: "",
		videoWidth: "",
		videoHeight: "",
		card: "summary",
		robots: "",
		category: "",
		url: `/auth/validatetwofactorauth/${awtdParams.userid}`,
		author: "",
		createdAt: "",
		updatedAt: "",
		locales: "",
		posType: "page",
	});
}

const ValidateTwoFactorAuthentication = async ({ params, searchParams }) => {
	const awtdParams = await params;

	const { settings } = await getGlobalData();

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
									<ValidateTwoFactorAuthenticationForm />
								</div>
							</div>
						</Globalcontent>
					</div>
				</div>
			) : (
				<ErrorPage />
			)}
		</>
	);
};

export default ValidateTwoFactorAuthentication;
