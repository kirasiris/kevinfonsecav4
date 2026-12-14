"use client";
import { Suspense } from "react";
import Single from "./single";
import { CommentFeedSkeleton } from "./skeletons";
import NumericPagination from "@/layout/numericpagination";
import NothingFoundAlert from "@/layout/nothingfoundalert";
import Globalcontent from "@/layout/content";
import { useResolved } from "@/helpers/useresolved";

const MAX_SKELETON_CARDS = 10;

const Comments = ({ objects, searchParams }) => {
	const resolvedObjects = useResolved(objects);

	if (!(resolvedObjects?.data?.length > 0)) return <NothingFoundAlert />;

	return (
		<>
			{resolvedObjects.data.map((comment) => (
				<Single key={comment._id} object={comment} />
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

const List = ({ objects = [], searchParams = {} }) => {
	const skeletonCards = Math.min(
		Math.max(Number(searchParams.limit) || 10, 1),
		MAX_SKELETON_CARDS,
	);

	return (
		<section className="py-5">
			<div className="container">
				<div className="row">
					<Globalcontent containerClasses="col-lg-8 mx-auto">
						<Suspense fallback={<CommentFeedSkeleton count={skeletonCards} />}>
							<Comments objects={objects} searchParams={searchParams} />
						</Suspense>
					</Globalcontent>
				</div>
			</div>
		</section>
	);
};

export default List;
