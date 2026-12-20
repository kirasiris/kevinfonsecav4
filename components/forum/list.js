"use client";
import { Suspense } from "react";
import Single from "./single";
import Sidebar from "@/layout/forum/sidebar";
import Globalcontent from "@/layout/content";
import {
	ForumRowsSkeleton,
	skeletonCountOf,
} from "@/components/global/publicskeletons";
import {
	StreamedFeatured,
	StreamedPage,
} from "@/components/global/streamedlist";

const List = ({
	featured = {},
	objects = [],
	params = {},
	searchParams = {},
}) => {
	return (
		<section className="py-5">
			<div className="container">
				<div className="row">
					<Globalcontent>
						{/* {params.category !== undefined &&
							params.subcategory !== undefined && (
								<CreateForumForm params={params} searchParams={searchParams} />
							)} */}
						{/* Featured list */}
						<Suspense fallback={null}>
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
									<ForumRowsSkeleton
										count={skeletonCountOf(searchParams.limit)}
									/>
								}
							>
								<StreamedPage value={objects} searchParams={searchParams}>
									{(data) => (
										<ul className="list-group">
											{data.map((forum) => (
												<Single key={forum._id} object={forum} />
											))}
										</ul>
									)}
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
