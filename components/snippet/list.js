"use client";
import { Suspense } from "react";
import Single from "./single";
import Sidebar from "@/layout/snippet/sidebar";
import Globalcontent from "@/layout/content";
import {
	PostCardSkeleton,
	PostCardsSkeleton,
	skeletonCountOf,
} from "@/components/global/publicskeletons";
import {
	StreamedFeatured,
	StreamedPage,
} from "@/components/global/streamedlist";

const List = ({ featured = {}, objects = [], searchParams = {} }) => {
	return (
		<section className="py-5">
			<div className="container">
				<div className="row">
					<Globalcontent>
						{/* Featured list */}
						<Suspense fallback={<PostCardSkeleton textLines={2} />}>
							<StreamedFeatured value={featured}>
								{(data) =>
									data.map((featured) => (
										<Single
											key={featured._id}
											object={featured}
											fullWidth={true}
										/>
									))
								}
							</StreamedFeatured>
						</Suspense>
						{/* Blog list */}
						<div className="row">
							<Suspense
								fallback={
									<PostCardsSkeleton
										count={skeletonCountOf(searchParams.limit)}
										label="snippets"
										textLines={2}
									/>
								}
							>
								<StreamedPage value={objects} searchParams={searchParams}>
									{(data) =>
										data.map((blog) => <Single key={blog._id} object={blog} />)
									}
								</StreamedPage>
							</Suspense>
						</div>
					</Globalcontent>
					<Sidebar />
				</div>
			</div>
		</section>
	);
};

export default List;
