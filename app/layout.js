import "@/src/css/bootstrap.css";
import "@/src/css/global.css";
import "@/src/css/app.css";
import "@/src/css/text-editor.css";
import Script from "next/script";
import Menu from "@/layout/menu";
import Footer from "@/layout/footer";
import ThemeScript from "@/layout/themescript";
import InspectGuard from "@/layout/inspectguard";
import AuthSync from "@/components/global/authsync";
import AdBlockingRecovery from "@/components/global/adblockingrecovery";
import { getGlobalData } from "@/helpers/globalData";
import { BootstrapClient } from "@/helpers/bootstrapClient";

const RootLayout = async ({ children }) => {
	const { auth, settings, menus } = await getGlobalData();

	// "Enable Inspect Element" off blocks right-click and the view source
	// shortcuts for everyone but the admin, who never gets the script
	const isAdmin = Boolean(auth?.data?.role?.includes("founder"));
	const blockInspect = settings?.data?.inspectElement !== true && !isAdmin;

	return (
		<html lang="en" data-scroll-behavior="smooth">
			{/* HEAD SHOULD NEVER BE WITHIN LAYOUT FILE AS IT WILL ALWAYS TRY TO FETCH INFORMATION FROM ITSELF UNLESS CHILD PAGES USE THEIR OWN LAYOUT FILES WHICH ARE NOT BEING USED */}
			<body suppressHydrationWarning>
				<ThemeScript />
				<InspectGuard blocked={blockInspect} />
				{/* Logging out in one tab logs out in every open tab */}
				<AuthSync userId={auth?.data?._id} />
				<Menu
					auth={auth}
					title={settings?.data?.title}
					logo={settings?.data?.logo}
					canonical={process.env.NEXT_PUBLIC_WEBSITE_URL}
					menus={menus?.data}
				/>
				<main>{children}</main>
				<Footer
					canonical={process.env.NEXT_PUBLIC_WEBSITE_URL}
					menus={menus?.data}
				/>
				<BootstrapClient />
				<Script
					async
					src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7136941557526274"
					crossOrigin="anonymous"
				/>
				<Script
					src="https://fundingchoicesmessages.google.com/i/pub-7136941557526274?ers=1"
					async
				/>
				<AdBlockingRecovery />
				<Script
					src="https://kit.fontawesome.com/4cde37f226.js"
					crossOrigin="anonymous"
					async
					defer={true}
				/>
				<Script
					src="https://code.iconify.design/1/1.0.7/iconify.min.js"
					async
					defer={true}
				/>
			</body>
		</html>
	);
};

export default RootLayout;
