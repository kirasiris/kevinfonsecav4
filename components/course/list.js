"use client";
import { Suspense } from "react";
import Single from "./single";
import Sidebar from "@/layout/course/sidebar";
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
						<Suspense fallback={<PostCardSkeleton />}>
							<StreamedFeatured value={featured}>
								{(data) =>
									data.map((featured) => (
										<Single key={featured._id} object={featured} />
									))
								}
							</StreamedFeatured>
						</Suspense>
						{/* Course list */}
						<div className="row">
							<Suspense
								fallback={
									<PostCardsSkeleton
										count={skeletonCountOf(searchParams.limit, 32)}
										label="courses"
									/>
								}
							>
								<StreamedPage value={objects} searchParams={searchParams}>
									{(data) =>
										data.map((course) => (
											<Single key={course._id} object={course} />
										))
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
