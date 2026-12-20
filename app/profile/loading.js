"use client";
import { usePathname, useSearchParams } from "next/navigation";
import {
	ProfileReadPageSkeleton,
	ProfilesPageSkeleton,
	PublicReadPageSkeleton,
	skeletonCountOf,
} from "@/components/global/publicskeletons";

const Loading = () => {
	const [section, first, , subpage] = (usePathname() || "")
		.split("/")
		.filter(Boolean);
	const limit = useSearchParams().get("limit");

	if (section !== "profile") return <>Loading users...</>;

	if (!first || first === "search")
		return <ProfilesPageSkeleton count={skeletonCountOf(limit, 12)} />;
	if (subpage === "map" || subpage === "photos")
		return <PublicReadPageSkeleton sidebar={false} />;
	return <ProfileReadPageSkeleton />;
};

export default Loading;
