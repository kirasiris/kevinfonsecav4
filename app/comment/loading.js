"use client";
import { usePathname } from "next/navigation";
import { HeaderSkeleton } from "@/components/blog/skeletons";
import {
	CommentArticleSkeleton,
	CommentFeedSkeleton,
} from "@/components/comment/skeletons";
import { CommentBoxSkeleton } from "@/components/global/commentbox";

const Loading = () => {
	const [section, id] = (usePathname() || "").split("/").filter(Boolean);

	if (section !== "comment") return <>Loading comments...</>;

	return (
		<>
			<HeaderSkeleton />
			<section className="py-5">
				<div className="container">
					<div className="row">
						<div className="col-lg-8 mx-auto">
							{id ? (
								<>
									<CommentArticleSkeleton />
									<CommentBoxSkeleton heading="Replies" />
								</>
							) : (
								<CommentFeedSkeleton />
							)}
						</div>
					</div>
				</div>
			</section>
		</>
	);
};

export default Loading;
