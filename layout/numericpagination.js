"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";

const range = (start, end) => {
	const length = Math.max(end - start, 0);
	const result = new Array(length);
	for (let i = 0; i < length; i++) {
		result[i] = start + i;
	}
	return result;
};

const NumericPagination = ({
	totalPages,
	searchParams = {},
	siblings = 1,
	isAdmin = true,
}) => {
	const router = useRouter();

	const page = Number(searchParams.page) || 1;
	const limit = Number(searchParams.limit) || 10;
	const sort = searchParams.sort || "-createdAt";
	const keyword = searchParams.keyword || "";
	const decrypt = searchParams.decrypt || "";
	const random = searchParams.random || "";
	const email = searchParams.email || "";
	const posttype = searchParams.postType || "";

	const totalPagesNum = Number(totalPages);
	const siblingsNum = Number(siblings);

	const currentPage = Math.max(1, Math.min(page, totalPagesNum));

	const buildHref = (targetPage) => {
		const params = new URLSearchParams();
		params.set("page", String(targetPage));
		params.set("limit", String(limit));
		params.set("sort", sort);
		if (keyword) params.set("keyword", keyword);
		if (posttype) params.set("postType", posttype);
		if (decrypt === "true") params.set("decrypt", "true");
		if (random === "true") params.set("random", "true");
		if (email) params.set("email", email);
		return `?${params.toString()}`;
	};
	const buildExtraParams = () => {
		const params = new URLSearchParams();
		params.set("sort", sort);
		if (keyword) params.set("keyword", keyword);
		if (posttype) params.set("postType", posttype);
		if (decrypt === "true") params.set("decrypt", "true");
		if (random === "true") params.set("random", "true");
		if (email) params.set("email", email);
		const str = params.toString();
		return str ? `&${str}` : "";
	};

	const getPaginationRange = () => {
		const totalSlots = 7 + siblingsNum;

		if (totalSlots >= totalPagesNum) {
			return range(1, totalPagesNum + 1);
		}

		const leftSiblingIndex = Math.max(currentPage - siblingsNum, 1);
		const rightSiblingIndex = Math.min(
			currentPage + siblingsNum,
			totalPagesNum,
		);

		const showLeftDots = leftSiblingIndex > 2;
		const showRightDots = rightSiblingIndex < totalPagesNum - 2;

		if (!showLeftDots && showRightDots) {
			const leftItemsCount = 3 + 2 * siblingsNum;
			const leftRange = range(1, leftItemsCount + 1);
			return [...leftRange, "dots-right", totalPagesNum];
		}

		if (showLeftDots && !showRightDots) {
			const rightItemsCount = 3 + 2 * siblingsNum;
			const rightRange = range(
				totalPagesNum - rightItemsCount + 1,
				totalPagesNum + 1,
			);
			return [1, "dots-left", ...rightRange];
		}

		const middleRange = range(leftSiblingIndex, rightSiblingIndex + 1);
		return [1, "dots-left", ...middleRange, "dots-right", totalPagesNum];
	};

	const paginationRange = getPaginationRange();
	const isFirstPage = currentPage === 1;
	const isLastPage = currentPage === totalPagesNum;

	const handlePageLimit = (value) => {
		const newParams = buildExtraParams();
		router.push(`?page=1&limit=${Number(value)}${newParams}`);
	};

	const selectLimit = () => {
		return (
			<select
				id="pagination"
				name="pagination"
				aria-label="Results per page"
				value={limit}
				onChange={(e) => handlePageLimit(e.target.value)}
				className="form-select form-select-sm d-none d-md-block d-lg-block d-xl-block d-xxl-block p-2"
			>
				<option value={1}>1</option>
				<option value={3}>3</option>
				<option value={5}>5</option>
				<option value={10}>10</option>
				<option value={15}>15</option>
				<option value={20}>20</option>
				<option value={25}>25</option>
				<option value={50}>50</option>
				<option value={100}>100</option>
				<option value={250}>250</option>
				<option value={500}>500</option>
				<option value={750}>750</option>
				<option value={1000}>1000</option>
			</select>
		);
	};

	return (
		<nav
			aria-label="Pagination"
			className="pagination-container d-flex align-items-center justify-content-end"
		>
			{isAdmin && selectLimit()}
			<ul className="pagination justify-content-end m-0 my-1 mx-1">
				<li className={`page-item ${isFirstPage ? "disabled" : ""}`}>
					<Link
						href={buildHref(1)}
						scroll={false}
						className="page-link"
						aria-label="First page"
					>
						&laquo;&nbsp;First
					</Link>
				</li>

				<li className={`page-item ${isFirstPage ? "disabled" : ""}`}>
					<Link
						href={buildHref(Math.max(1, currentPage - 1))}
						className="page-link"
						scroll={false}
						aria-label="Previous page"
					>
						&lsaquo;&nbsp;
					</Link>
				</li>

				{paginationRange.map((item) => {
					if (typeof item === "string") {
						return (
							<li key={item} className="page-item disabled d-none d-md-block">
								<span className="page-link">&hellip;</span>
							</li>
						);
					}

					return (
						<li
							key={`page-${item}`}
							className={`page-item${
								item === currentPage ? " active" : ""
							} d-none d-md-block d-lg-block d-xl-block d-xxl-block`}
						>
							<Link
								href={buildHref(item)}
								className="page-link"
								scroll={false}
								aria-label={`Page ${item}`}
								aria-current={item === currentPage ? "page" : undefined}
							>
								{item}
							</Link>
						</li>
					);
				})}

				<li className={`page-item ${isLastPage ? "disabled" : ""}`}>
					<Link
						href={buildHref(Math.min(totalPagesNum, currentPage + 1))}
						className="page-link"
						scroll={false}
						aria-label="Next page"
					>
						&rsaquo;&nbsp;
					</Link>
				</li>

				<li className={`page-item ${isLastPage ? "disabled" : ""}`}>
					<Link
						href={buildHref(totalPagesNum)}
						className="page-link"
						scroll={false}
						aria-label="Last page"
					>
						&raquo;&nbsp;Last
					</Link>
				</li>
			</ul>
		</nav>
	);
};

export default NumericPagination;
