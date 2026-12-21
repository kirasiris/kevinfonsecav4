"use client";
import { Suspense } from "react";
import Single from "./single";
import { PenCardSkeleton, PenGridSkeleton } from "./skeletons";
import Sidebar from "@/layout/snippet/sidebar";
import Globalcontent from "@/layout/content";
import { skeletonCountOf } from "@/components/global/publicskeletons";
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
						<Suspense
							fallback={
								<div className="row row-cols-1 g-4 mb-4">
									<PenCardSkeleton fullWidth={true} />
								</div>
							}
						>
							<StreamedFeatured value={featured}>
								{(data) => (
									<div className="row row-cols-1 g-4 mb-4">
										{data.map((snippet) => (
											<Single
												key={snippet._id}
												object={snippet}
												fullWidth={true}
											/>
										))}
									</div>
								)}
							</StreamedFeatured>
						</Suspense>
						<Suspense
							fallback={
								<PenGridSkeleton
									count={skeletonCountOf(searchParams.limit)}
									label="snippets"
								/>
							}
						>
							<StreamedPage value={objects} searchParams={searchParams}>
								{(data) => (
									<div className="row row-cols-1 row-cols-md-2 g-4">
										{data.map((snippet) => (
											<Single key={snippet._id} object={snippet} />
										))}
									</div>
								)}
							</StreamedPage>
						</Suspense>
					</Globalcontent>
					<Sidebar />
				</div>
			</div>
		</section>
	);
};

export default List;
