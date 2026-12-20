"use client";
import { usePathname } from "next/navigation";
import { HeaderSkeleton } from "@/components/blog/skeletons";
import { FeedSkeleton } from "@/components/global/publicskeletons";

const Loading = () => {
	const [section] = (usePathname() || "").split("/").filter(Boolean);

	if (section !== "post") return <>Loading posts...</>;

	return (
		<>
			<HeaderSkeleton />
			<section className="py-5">
				<div className="container">
					<div className="row">
						<FeedSkeleton />
					</div>
				</div>
			</section>
		</>
	);
};

export default Loading;
