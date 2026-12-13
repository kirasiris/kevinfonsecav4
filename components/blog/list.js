"use client";
import { Suspense } from "react";
import Single from "./single";
import { BlogCardSkeleton, BlogGridSkeleton } from "./skeletons";
import NumericPagination from "@/layout/numericpagination";
import NothingFoundAlert from "@/layout/nothingfoundalert";
import Sidebar from "@/layout/blog/sidebar";
import Globalcontent from "@/layout/content";
import { useResolved } from "@/helpers/useresolved";

const MAX_SKELETON_CARDS = 12;

const FeaturedBlogs = ({ featured }) => {
	const resolvedFeatured = useResolved(featured);

	if (!(resolvedFeatured?.data?.length > 0)) return null;

	return resolvedFeatured.data.map((blog) => (
		<Single key={blog._id} object={blog} fullWidth={true} />
	));
};

const Blogs = ({ objects, searchParams }) => {
	const resolvedObjects = useResolved(objects);

	if (!(resolvedObjects?.data?.length > 0)) return <NothingFoundAlert />;

	return (
		<>
			{resolvedObjects.data.map((blog) => (
				<Single key={blog._id} object={blog} />
			))}
			<NumericPagination
				totalPages={
					resolvedObjects?.pagination?.totalpages ||
					Math.ceil(resolvedObjects?.data?.length / searchParams.limit)
				}
				searchParams={searchParams}
				siblings={1}
			/>
		</>
	);
};

const List = ({
	featured = {},
	objects = [],
	searchParams = {},
	categories = [],
	quotes = [],
}) => {
	const skeletonCards = Math.min(
		Math.max(Number(searchParams.limit) || 10, 1),
		MAX_SKELETON_CARDS,
	);

	return (
		<section className="py-5">
			<div className="container">
				<div className="row">
					<Globalcontent>
						<Suspense fallback={<BlogCardSkeleton fullWidth featured />}>
							<FeaturedBlogs featured={featured} />
						</Suspense>
						<div className="row">
							<Suspense fallback={<BlogGridSkeleton count={skeletonCards} />}>
								<Blogs objects={objects} searchParams={searchParams} />
							</Suspense>
						</div>
					</Globalcontent>
					<Sidebar
						quotes={quotes}
						categories={categories}
						categoryTypes={["blog"]}
						includeSubcategories={false}
					/>
				</div>
			</div>
		</section>
	);
};

export default List;
