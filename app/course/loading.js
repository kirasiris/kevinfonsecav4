"use client";
import { usePathname, useSearchParams } from "next/navigation";
import Sidebar from "@/layout/course/sidebar";
import {
	CourseReadPageSkeleton,
	CourseVideoPageSkeleton,
	PublicListPageSkeleton,
	skeletonCountOf,
} from "@/components/global/publicskeletons";

const LIST_ROUTES = ["category", "subcategory", "search"];

const Loading = () => {
	const [section, first, ...rest] = (usePathname() || "")
		.split("/")
		.filter(Boolean);
	const limit = useSearchParams().get("limit");

	if (section !== "course") return <>Loading courses...</>;

	if (!first || LIST_ROUTES.includes(first))
		return (
			<PublicListPageSkeleton
				count={skeletonCountOf(limit, 32)}
				label="courses"
				sidebar={<Sidebar />}
			/>
		);
	if (rest.includes("video")) return <CourseVideoPageSkeleton />;
	return <CourseReadPageSkeleton />;
};

export default Loading;
