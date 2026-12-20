import Header from "@/layout/header";
import Globalcontent from "@/layout/content";
import Sidebar from "@/layout/contact/sidebar";
import ErrorPage from "@/layout/errorpage";
import ContactForm from "@/forms/contact/contactform";
import { buildMetadata } from "@/helpers/metadata";
import { getGlobalData } from "@/helpers/globalData";

export async function generateMetadata() {
	const { settings } = await getGlobalData();

	return buildMetadata({
		title: `${settings?.data?.title} - Contact`,
		description: settings.data.text,
		favicon: settings?.data?.favicon?.location?.secure_location,
		postImage: settings.data.showcase_image?.location?.secure_location,
		imageWidth: "",
		imageHeight: "",
		videoWidth: "",
		videoHeight: "",
		card: "summary",
		robots: "",
		category: "",
		url: `/contact`,
		author: settings.data.author,
		createdAt: settings.data.createdAt,
		updatedAt: settings.data.updatedAt,
		locales: "",
		posType: "page",
	});
}

const ContactIndex = async ({ params, searchParams }) => {
	const { settings } = await getGlobalData();

	return (
		<>
			{settings?.data?.maintenance === false ? (
				<>
					<Header
						title="Contact Page"
						description="Do not hesitate to contact me!"
					/>
					<section className="py-5">
						<div className="container">
							<div className="row">
								<Globalcontent>
									<ContactForm />
								</Globalcontent>
								<Sidebar object={settings} />
							</div>
						</div>
					</section>
				</>
			) : (
				<ErrorPage />
			)}
		</>
	);
};

export default ContactIndex;
