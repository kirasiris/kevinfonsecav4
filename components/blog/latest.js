"use client";
import { Suspense } from "react";
import Link from "next/link";
import Single from "./single";
import { BlogGridSkeleton } from "./skeletons";
import { useResolved } from "@/helpers/useresolved";

const MAX_SKELETON_CARDS = 12;

const Frame = ({ children }) => {
	return (
		<section id="blogs" className="border-bottom py-5">
			<div className="container">
				<h2 className="page-section-heading display-5 text-uppercase text-secondary my-5">
					<Link href={`/blog`}>Latest Blogs</Link>
				</h2>
				<div className="row">{children}</div>
			</div>
		</section>
	);
};

const Blogs = ({ objects }) => {
	const resolvedObjects = useResolved(objects);

	if (!(resolvedObjects?.data?.length > 0)) return null;

	return (
		<Frame>
			{resolvedObjects.data.map((blog) => (
				<Single
					key={blog._id}
					object={blog}
					imageWidth={`415`}
					imageHeight={`207`}
				/>
			))}
		</Frame>
	);
};

const LatestBlogs = ({ objects = [], limit = 6 }) => {
	const skeletonCards = Math.min(
		Math.max(Number(limit) || 6, 1),
		MAX_SKELETON_CARDS,
	);

	return (
		<Suspense
			fallback={
				<Frame>
					<BlogGridSkeleton count={skeletonCards} />
				</Frame>
			}
		>
			<Blogs objects={objects} />
		</Suspense>
	);
};

export default LatestBlogs;
