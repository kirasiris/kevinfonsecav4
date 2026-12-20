"use client";
import { Suspense } from "react";
import Single from "./single";
import Sidebar from "@/layout/quiz/sidebar";
import Globalcontent from "@/layout/content";
import {
	QuizCardSkeleton,
	QuizCardsSkeleton,
	skeletonCountOf,
} from "@/components/global/publicskeletons";
import {
	StreamedFeatured,
	StreamedPage,
} from "@/components/global/streamedlist";

const List = ({
	featured = {},
	objects = [],
	searchParams = {},
	categories = [],
}) => {
	return (
		<section className="py-5">
			<div className="container">
				<div className="row">
					<Globalcontent>
						{/* Featured list */}
						<Suspense fallback={<QuizCardSkeleton />}>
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
									<QuizCardsSkeleton
										count={skeletonCountOf(searchParams.limit)}
									/>
								}
							>
								<StreamedPage value={objects} searchParams={searchParams}>
									{(data) =>
										data.map((quiz) => <Single key={quiz._id} object={quiz} />)
									}
								</StreamedPage>
							</Suspense>
						</div>
					</Globalcontent>
					<Sidebar categories={categories} />
				</div>
			</div>
		</section>
	);
};

export default List;
