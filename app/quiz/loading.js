"use client";
import { usePathname, useSearchParams } from "next/navigation";
import {
	PublicListPageSkeleton,
	PublicReadPageSkeleton,
	skeletonCountOf,
} from "@/components/global/publicskeletons";

const LIST_ROUTES = ["category", "search", "results"];

const Loading = () => {
	const [section, first, second] = (usePathname() || "")
		.split("/")
		.filter(Boolean);
	const limit = useSearchParams().get("limit");

	if (section !== "quiz") return <>Loading quizzes...</>;

	const isResult = first === "results" && Boolean(second);
	if (!first || (LIST_ROUTES.includes(first) && !isResult))
		return (
			<PublicListPageSkeleton
				variant="quizzes"
				count={skeletonCountOf(limit)}
				categories
			/>
		);
	return (
		<PublicReadPageSkeleton
			sidebar={false}
			column="col-lg-8"
			image={!isResult}
		/>
	);
};

export default Loading;
