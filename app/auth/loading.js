"use client";
import { usePathname } from "next/navigation";
import Sidebar from "@/layout/auth/sidebar";
import {
	AccountFormPageSkeleton,
	CenteredFormPageSkeleton,
} from "@/components/global/publicskeletons";

const CENTERED = {
	login: { title: "Login", fields: 2 },
	register: { title: "Register", fields: 4 },
	recover: { title: "Recover", fields: 1 },
	resetpassword: { title: "Reset password", fields: 2 },
	confirmemail: { title: "Confirm Account", fields: 1 },
	validatetwofactorauth: { fields: 1 },
	verifytwofactorauth: { fields: 1 },
};

const ACCOUNT = {
	editbasics: { title: "Edit\u00a0Basics", fields: 4 },
	editabout: { title: "Edit\u00a0About", fields: 3 },
	edittwofactorauthentication: { title: "Edit\u00a02FA", fields: 2 },
	editsecurity: { title: "Edit\u00a0Password", fields: 3 },
	addresses: { fields: 4 },
	referrals: { fields: 3 },
	fediverse: { fields: 2 },
	stripe: { fields: 2 },
	deleteaccount: { fields: 1 },
};

const Loading = () => {
	const [section, page, child] = (usePathname() || "")
		.split("/")
		.filter(Boolean);

	if (section !== "auth") return <>Loading...</>;

	if (CENTERED[page]) return <CenteredFormPageSkeleton {...CENTERED[page]} />;

	const config =
		child === "create"
			? {
					title:
						page === "addresses"
							? "Add\u00a0an\u00a0Address"
							: "Add\u00a0an\u00a0Email",
					fields: 3,
				}
			: (ACCOUNT[page] ?? { fields: 3 });

	return <AccountFormPageSkeleton sidebar={<Sidebar />} {...config} />;
};

export default Loading;
