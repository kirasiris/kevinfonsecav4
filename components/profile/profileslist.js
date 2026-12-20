"use client";
import { Suspense } from "react";
import Single from "./single";
import Globalcontent from "@/layout/content";
import {
	ProfileCardsSkeleton,
	skeletonCountOf,
} from "@/components/global/publicskeletons";
import { StreamedPage } from "@/components/global/streamedlist";

const List = ({ objects = [], searchParams = {} }) => {
	return (
		<section className="py-5">
			<div className="container">
				<div className="row">
					<Globalcontent containerClasses="col-lg-12">
						{/* User list */}
						<div className="row">
							<Suspense
								fallback={
									<ProfileCardsSkeleton
										count={skeletonCountOf(searchParams.limit, 12)}
									/>
								}
							>
								<StreamedPage value={objects} searchParams={searchParams}>
									{(data) =>
										data.map((user) => <Single key={user._id} object={user} />)
									}
								</StreamedPage>
							</Suspense>
						</div>
					</Globalcontent>
				</div>
			</div>
		</section>
	);
};

export default List;
