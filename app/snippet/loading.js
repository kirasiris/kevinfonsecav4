"use client";
import { usePathname, useSearchParams } from "next/navigation";
import Sidebar from "@/layout/snippet/sidebar";
import { skeletonCountOf } from "@/components/global/publicskeletons";
import {
	PenPageSkeleton,
	SnippetsPageSkeleton,
} from "@/components/snippet/skeletons";

const LIST_ROUTES = ["category", "search"];

const Loading = () => {
	const [section, first] = (usePathname() || "").split("/").filter(Boolean);
	const limit = useSearchParams().get("limit");

	if (section !== "snippet") return <>Loading snippets...</>;

	if (!first || LIST_ROUTES.includes(first))
		return (
			<SnippetsPageSkeleton
				count={skeletonCountOf(limit)}
				sidebar={<Sidebar />}
			/>
		);

	if (first === "full")
		return <PenPageSkeleton editors={false} header={false} />;

	return <PenPageSkeleton />;
};

export default Loading;
