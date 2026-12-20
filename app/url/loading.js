"use client";
import { useSearchParams } from "next/navigation";
import {
	ToolListPageSkeleton,
	skeletonCountOf,
} from "@/components/global/publicskeletons";

const Loading = () => {
	const limit = useSearchParams().get("limit");
	return (
		<ToolListPageSkeleton count={skeletonCountOf(limit)} label="short URLs" />
	);
};

export default Loading;
