"use client";
import { Suspense } from "react";
import Single from "./single";
import { ThemeGridSkeleton } from "./skeletons";
import { useResolved } from "@/helpers/useresolved";

const MAX_SKELETON_CARDS = 12;

const Frame = ({ children }) => {
	return (
		<section id="themes" className="py-5">
			<div className="container">
				<h2 className="page-section-heading display-5 text-uppercase text-secondary my-5">
					<a
						href={`${process.env.NEXT_PUBLIC_ARMED_CODELLC_URL}/theme`}
						target="_blank"
						rel="noreferrer noopener"
					>
						Latest Themes
					</a>
				</h2>
				<div className="row">{children}</div>
			</div>
		</section>
	);
};

const Themes = ({ objects }) => {
	const resolvedObjects = useResolved(objects);

	if (!(resolvedObjects?.data?.length > 0)) return null;

	return (
		<Frame>
			{resolvedObjects.data.map((theme) => (
				<Single key={theme._id} object={theme} />
			))}
		</Frame>
	);
};

const LatestThemes = ({ objects = [], limit = 6 }) => {
	const skeletonCards = Math.min(
		Math.max(Number(limit) || 6, 1),
		MAX_SKELETON_CARDS,
	);

	return (
		<Suspense
			fallback={
				<Frame>
					<ThemeGridSkeleton count={skeletonCards} />
				</Frame>
			}
		>
			<Themes objects={objects} />
		</Suspense>
	);
};

export default LatestThemes;
