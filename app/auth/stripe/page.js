import { Suspense } from "react";
import { redirect } from "next/navigation";
import Sidebar from "@/layout/auth/sidebar";
import Globalcontent from "@/layout/content";
import Loading from "@/app/blog/loading";
import RequestStripeOnboardingLinkForm from "@/forms/auth/requeststripeonboardinglinkform";
import StripePayoutSettingsForm from "@/forms/auth/stripepayoutsettingsform";
import { buildMetadata } from "@/helpers/metadata";
import { getGlobalData } from "@/helpers/globalData";
import ErrorPage from "@/layout/errorpage";

export async function generateMetadata() {
	const { auth, settings } = await getGlobalData();

	return buildMetadata({
		title: `${settings?.data?.title} - Account Stripe`,
		description: "Your account stripe settings",
		favicon: settings?.data?.favicon?.location?.secure_location,
		postImage: settings.data.showcase_image?.location?.secure_location,
		imageWidth: "",
		imageHeight: "",
		videoWidth: "",
		videoHeight: "",
		card: "summary",
		robots: "",
		category: "",
		url: `/auth/stripe`,
		author: "",
		createdAt: "",
		updatedAt: "",
		locales: "",
		posType: "page",
	});
}

const StripeSettings = async ({ params, searchParams }) => {
	const { auth, settings } = await getGlobalData();

	// Redirect if user is not logged in
	(auth?.error?.statusCode === 401 || !auth?.data?.isOnline) &&
		redirect(`/auth/login`);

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
											<p className="m-1">Stripe&nbsp;Settings</p>
										</div>
										<div className="float-end">
											{(auth.data.stripe.stripeOnboardingLink === "" ||
												auth.data.stripe.stripeOnboardingLink === undefined ||
												auth.data.stripe.stripeOnboardingLink === null) && (
												<RequestStripeOnboardingLinkForm
													userId={auth.data._id}
												/>
											)}
										</div>
									</div>
									<ul className="list-group list-group-flush">
										{auth.data.stripe.stripeCustomerId !== "" &&
											auth.data.stripe.stripeCustomerId !== undefined &&
											auth.data.stripe.stripeCustomerId !== null && (
												<li className="list-group-item">
													Customer&nbsp;ID:&nbsp;
													<code>{auth.data.stripe.stripeCustomerId}</code>
												</li>
											)}
										{auth.data.stripe.stripeAccountId !== "" &&
											auth.data.stripe.stripeAccountId !== undefined &&
											auth.data.stripe.stripeAccountId !== null && (
												<li className="list-group-item">
													Account&nbsp;ID:&nbsp;
													<code>{auth.data.stripe.stripeAccountId}</code>
												</li>
											)}
										<li className="list-group-item">
											Charges&nbsp;Enabled:&nbsp;
											<code>
												{auth.data.stripe.stripeChargesEnabled.toString()}
											</code>
										</li>
										{auth.data.stripe.stripeOnboardingLink !== "" &&
											auth.data.stripe.stripeOnboardingLink !== undefined &&
											auth.data.stripe.stripeOnboardingLink !== null && (
												<li className="list-group-item">
													OnBoarding&nbsp;Link:&nbsp;
													<code>{auth.data.stripe.stripeOnboardingLink}</code>
												</li>
											)}
										{auth.data.stripe.latestStripeCheckoutLink !== "" &&
											auth.data.stripe.latestStripeCheckoutLink !== undefined &&
											auth.data.stripe.latestStripeCheckoutLink !== null && (
												<li className="list-group-item">
													Latest&nbsp;Checkout&nbsp;Link:&nbsp;
													<code>
														{auth.data.stripe.latestStripeCheckoutLink}
													</code>
												</li>
											)}
										<li className="list-group-item">
											<p className="m-0">
												Update&nbsp;your&nbsp;Stripe&nbsp;account&nbsp;details&nbsp;or&nbsp;view&nbsp;your&nbsp;previous&nbsp;payouts.
											</p>
											<StripePayoutSettingsForm />
											<p className="m-0">
												You&nbsp;have&nbsp;to&nbsp;
												<b className="text-bg-primary text-decoration-underline">
													wait&nbsp;a&nbsp;few&nbsp;seconds&nbsp;after&nbsp;clicking&nbsp;the&nbsp;link&nbsp;above&nbsp;before&nbsp;being&nbsp;redirected.
												</b>
											</p>
										</li>
									</ul>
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

export default StripeSettings;
