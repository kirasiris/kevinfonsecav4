"use client";
import { usePathname, useSearchParams } from "next/navigation";
import {
	ChangelogPageSkeleton,
	PublicReadPageSkeleton,
	skeletonCountOf,
} from "@/components/global/publicskeletons";

const Loading = () => {
	const [section, first] = (usePathname() || "").split("/").filter(Boolean);
	const limit = useSearchParams().get("limit");

	if (section !== "changelog") return <>Loading changelogs...</>;

	if (!first) return <ChangelogPageSkeleton count={skeletonCountOf(limit)} />;
	return <PublicReadPageSkeleton sidebar={false} image={false} />;
};

export default Loading;
