"use client";
import { usePathname, useSearchParams } from "next/navigation";
import Sidebar from "@/layout/snippet/sidebar";
import {
	PublicListPageSkeleton,
	PublicReadPageSkeleton,
	skeletonCountOf,
} from "@/components/global/publicskeletons";

const LIST_ROUTES = ["category", "search"];

const Loading = () => {
	const [section, first] = (usePathname() || "").split("/").filter(Boolean);
	const limit = useSearchParams().get("limit");

	if (section !== "snippet") return <>Loading snippets...</>;

	if (!first || LIST_ROUTES.includes(first))
		return (
			<PublicListPageSkeleton
				variant="snippets"
				count={skeletonCountOf(limit)}
				label="snippets"
				sidebar={<Sidebar />}
			/>
		);
	return <PublicReadPageSkeleton sidebar={false} image={false} />;
};

export default Loading;
