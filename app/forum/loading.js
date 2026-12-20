"use client";
import { usePathname, useSearchParams } from "next/navigation";
import Sidebar from "@/layout/forum/sidebar";
import {
	PublicListPageSkeleton,
	PublicReadPageSkeleton,
	skeletonCountOf,
} from "@/components/global/publicskeletons";

const LIST_ROUTES = ["category", "subcategory", "search"];

const Loading = () => {
	const [section, first] = (usePathname() || "").split("/").filter(Boolean);
	const limit = useSearchParams().get("limit");

	if (section !== "forum") return <>Loading courses...</>;

	if (!first || LIST_ROUTES.includes(first))
		return (
			<PublicListPageSkeleton
				variant="forums"
				count={skeletonCountOf(limit)}
				label="topics"
				sidebar={<Sidebar />}
			/>
		);
	return <PublicReadPageSkeleton image={false} sidebar={<Sidebar />} />;
};

export default Loading;
