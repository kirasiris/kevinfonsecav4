import { redirect } from "next/navigation";
import Link from "next/link";
import Globalcontent from "@/layout/content";
import RegisterForm from "@/forms/auth/registerform";
import { buildMetadata } from "@/helpers/metadata";
import { getGlobalData } from "@/helpers/globalData";
import ErrorPage from "@/layout/errorpage";

export async function generateMetadata() {
	const { auth, settings } = await getGlobalData();

	return buildMetadata({
		title: `${settings?.data?.title} - Register`,
		description: "Create an account",
		favicon: settings?.data?.favicon?.location?.secure_location,
		postImage: settings.data.showcase_image?.location?.secure_location,
		imageWidth: "",
		imageHeight: "",
		videoWidth: "",
		videoHeight: "",
		card: "summary",
		robots: "",
		category: "",
		url: `/auth/register`,
		author: "",
		createdAt: "",
		updatedAt: "",
		locales: "",
		posType: "page",
	});
}

const Register = async ({ params, searchParams }) => {
	const { auth, settings } = await getGlobalData();

	// Redirect if user is logged in
	auth?.data?.isOnline && redirect(`/`);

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
					className="container align-content-center"
					style={{
						height: "100vh",
					}}
				>
					<div className="row">
						<Globalcontent containerClasses="col-lg-12">
							<div className="card">
								<div className="card-header">Register</div>
								<div className="card-body">
									<RegisterForm />
								</div>
								<div className="card-footer">
									<Link
										href={{
											pathname: `/auth/login`,
											query: {},
										}}
									>
										Login
									</Link>
									&nbsp;|&nbsp;
									<Link
										href={{
											pathname: `/auth/recover`,
											query: {},
										}}
									>
										Forgot password?
									</Link>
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

export default Register;
