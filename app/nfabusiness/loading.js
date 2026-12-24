"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { BusinessDashboardSkeleton } from "@/components/nfabusiness/dashboard/skeletons";
import {
	MediaReadSkeleton,
	RealEstateReadSkeleton,
} from "@/components/global/filemanagerskeletons";
import {
	FormSkeleton,
	ListPageSkeleton,
	NFA_SECTIONS,
	ReadSkeleton,
} from "@/components/nfabusiness/skeletons";

const READ_LAYOUTS = {
	acquisitionsdisposals: "sheet",
	reviews: "article",
	serviceemails: "email",
	weapons: "article",
};

const formLayoutOf = (section, rest) => {
	if (rest.includes("useraccount") || rest.includes("certificate"))
		return "plain";
	if (section === "acquisitionsdisposals") return "grid";
	return "sidebar";
};

const Loading = () => {
	const pathname = usePathname();
	const searchParams = useSearchParams();

	const [root, section, ...rest] = pathname.split("/").filter(Boolean);
	const rows = searchParams.get("limit") ?? 10;

	if (root !== "nfabusiness") return <>Loading NFA business...</>;
	if (!section) return <BusinessDashboardSkeleton />;

	if (rest.includes("create") || rest.includes("update"))
		return <FormSkeleton variant={formLayoutOf(section, rest)} />;

	// The platform settings are one long form rather than a list of anything
	if (section === "settings") return <FormSkeleton variant="sidebar" />;

	if (rest[0] === "read" && section === "courses")
		return <MediaReadSkeleton manager="lessons" rows={rows} />;
	if (rest[0] === "read" && section === "realestates")
		return <RealEstateReadSkeleton />;

	if (rest[0] === "read")
		return (
			<ReadSkeleton
				variant={READ_LAYOUTS[section] ?? "detail"}
				section={section}
				rows={rows}
			/>
		);

	if (NFA_SECTIONS[section])
		return <ListPageSkeleton section={section} rows={rows} />;

	return <>Loading NFA business...</>;
};

export default Loading;
