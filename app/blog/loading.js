"use client";
import { usePathname } from "next/navigation";
import Globalcontent from "@/layout/content";
import { SidebarSkeleton } from "@/layout/blog/sidebar";
import {
	BlogArticleSkeleton,
	BlogListSkeleton,
	HeaderSkeleton,
} from "@/components/blog/skeletons";

const Loading = () => {
	const [section, first] = (usePathname() || "").split("/").filter(Boolean);

	if (section !== "blog") return <>Loading blogs...</>;

	const isArticle =
		Boolean(first) && first !== "category" && first !== "search";

	return (
		<>
			<HeaderSkeleton lines={isArticle ? 2 : 1} description={!isArticle} />
			<section className="py-5">
				<div className="container">
					<div className="row">
						<Globalcontent>
							{isArticle ? <BlogArticleSkeleton /> : <BlogListSkeleton />}
						</Globalcontent>
						<SidebarSkeleton />
					</div>
				</div>
			</section>
		</>
	);
};

export default Loading;
