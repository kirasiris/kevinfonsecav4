import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import "@/src/css/admin.css";
import NFAMenu from "@/components/nfabusiness/nfamenu";
import Loading from "@/app/nfabusiness/loading";
import { buildMetadata } from "@/helpers/metadata";
import { getGlobalData } from "@/helpers/globalData";

export async function generateMetadata() {
	const { settings } = await getGlobalData();

	return buildMetadata({
		title: `${settings?.data?.title} - NFA Business`,
		description: "Manage business",
		favicon: settings?.data?.favicon?.location?.secure_location,
		postImage: "",
		imageWidth: "",
		imageHeight: "",
		videoWidth: "",
		videoHeight: "",
		card: "summary",
		robots: "",
		category: "",
		url: `/nfabusiness`,
		author: "",
		createdAt: "",
		updatedAt: "",
		locales: "",
		posType: "page",
	});
}

export default async function AdminLayout({ children }) {
	const { auth, settings } = await getGlobalData();

	// Redirect if user is not logged in
	(auth?.error?.statusCode === 401 || !auth?.data?.isOnline) &&
		redirect(`/auth/login`);

	// Redirec if not founder
	auth?.data?.isOnline &&
		!auth?.data?.role?.includes("founder") &&
		redirect(`/`);

	return (
		<Suspense fallback={<Loading />}>
			<div className="nfabusiness-header border-top p-3 d-flex align-items-center gap-3">
				{/* Mobile menu button - visible on smaller screens */}
				<button
					className="btn btn-light d-lg-none"
					type="button"
					data-bs-toggle="offcanvas"
					data-bs-target="#mobileSidebar"
					aria-controls="mobileSidebar"
				>
					<i className="fa-solid fa-bars" aria-hidden="true" />
					<span className="visually-hidden">Open the menu</span>
				</button>
				<h5 className="mb-0">Dashboard</h5>
				<div className="ms-auto">
					<Link
						href={{
							pathname: process.env.NEXT_PUBLIC_WEBSITE_URL,
							query: {},
						}}
						className="btn btn-secondary btn-sm"
						target="_blank"
					>
						View Site
					</Link>
				</div>
			</div>
			<div className="d-flex" style={{ minWidth: 0 }}>
				{/* Desktop Sidebar - visible on lg and up */}
				<aside className="nfabusiness-sidebar border-end d-none d-lg-flex flex-column">
					<NFAMenu auth={auth} settings={settings} />
				</aside>
				{/* Smaller Device Sidebar */}
				<div
					className="bg-dark text-bg-dark offcanvas offcanvas-start"
					tabIndex={-1}
					id="mobileSidebar"
					aria-labelledby="mobileSidebarLabel"
				>
					<div className="offcanvas-header border-bottom">
						<h5 className="text-white offcanvas-title" id="mobileSidebarLabel">
							Menu
						</h5>
						<button
							type="button"
							className="btn-close btn-close-white"
							data-bs-dismiss="offcanvas"
							aria-label="Close"
						/>
					</div>
					<div className="offcanvas-body p-0 d-flex flex-column">
						<NFAMenu auth={auth} settings={settings} />
					</div>
				</div>
				<div className="flex-grow-1 min-vh-100">
					<section className="p-1">{children}</section>
				</div>
			</div>
		</Suspense>
	);
}
