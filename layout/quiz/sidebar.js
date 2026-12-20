"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useState } from "react";
import Globalsidebar from "../sidebar";
import { useResolved } from "@/helpers/useresolved";
import { SidebarCardSkeleton } from "@/components/global/publicskeletons";

const CategoriesCard = ({ categories }) => {
	const resolved = useResolved(categories);
	if (!(resolved?.data?.length > 0)) return null;

	return (
		<div className="card mb-4">
			<div className="card-header">Categories</div>
			<div className="card-body p-0">
				<ul className="list-group list-group-flush">
					{resolved.data
						?.filter((c) => c.timesUsed >= 1)
						.map((category, index) => (
							<li
								key={category._id}
								className={`list-group-item ${category._id + "-" + index}`}
							>
								<Link
									href={{
										pathname: `/quiz/category/${category._id}/${category.slug}`,
										query: {
											page: 1,
											limit: 10,
										},
									}}
									className="btn btn-sm btn-link"
								>
									{category.title}
								</Link>
								<span className="badge bg-secondary rounded-pill">
									{category.timesUsed}
								</span>
								<ul className="list-group list-group-flush">
									{resolved.data
										.filter((c) => c.parentCategory?._id === category._id)
										.map((childC, index) => (
											<li
												key={childC._id}
												className={`list-group-item d-flex justify-content-between align-items-center ${
													childC._id + "-" + index
												}`}
											>
												<Link
													href={{
														pathname: `/quiz/category/${childC._id}/${childC.slug}`,
														query: {
															page: 1,
															limit: 10,
														},
													}}
													className="btn btn-sm btn-link"
												>
													{childC.title}
												</Link>
												<span className="badge bg-secondary rounded-pill">
													{childC.timesUsed}
												</span>
											</li>
										))}
								</ul>
							</li>
						))}
				</ul>
			</div>
		</div>
	);
};

const Sidebar = ({ categories = [] }) => {
	const router = useRouter();
	const [searchParams, setSearchParams] = useState({
		keyword: "",
	});

	const { keyword } = searchParams;

	const keywordQuery =
		keyword !== "" && keyword !== undefined ? `&keyword=${keyword}` : "";

	const searchData = async (e) => {
		e.preventDefault();
		router.push(`/quiz/search?page=1&limit=10&sort=-createdAt${keywordQuery}`);
	};

	return (
		<Globalsidebar>
			{/* Search box */}
			<div className="card mb-4">
				<div className="card-header">Search</div>
				<div className="card-body">
					<form onSubmit={searchData}>
						<div className="input-group">
							<input
								id="keyword"
								name="keyword"
								value={keyword}
								onChange={(e) => {
									setSearchParams({
										...searchParams,
										keyword: e.target.value,
									});
								}}
								type="text"
								className="form-control"
								placeholder="Enter search term..."
							/>
							<button
								type="submit"
								className="btn btn-secondary"
								disabled={keyword.length > 0 ? !true : !false}
							>
								Go!
							</button>
						</div>
					</form>
				</div>
			</div>
			{/* Categories box */}
			<Suspense fallback={<SidebarCardSkeleton title="Categories" />}>
				<CategoriesCard categories={categories} />
			</Suspense>
		</Globalsidebar>
	);
};

export default Sidebar;
