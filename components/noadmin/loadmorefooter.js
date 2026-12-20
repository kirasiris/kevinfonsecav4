"use client";
import { useEffect, useRef } from "react";

const PRELOAD_MARGIN = "0px 0px 400px 0px";

const LoadMoreFooter = ({
	hasMore = false,
	loading = false,
	error = "",
	loadMore = () => {},
	shown = 0,
	total = 0,
	noun = "items",
	paused = false,
}) => {
	const sentinelRef = useRef(null);
	const canAutoLoad = hasMore && !loading && !error && !paused;

	// Re-created after every batch so a sentinel that is still on screen
	// (short pages, tall monitors) keeps loading until it scrolls out of view.
	useEffect(() => {
		const target = sentinelRef.current;
		if (!canAutoLoad || !target || typeof IntersectionObserver === "undefined")
			return;
		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) loadMore();
			},
			{ rootMargin: PRELOAD_MARGIN },
		);
		observer.observe(target);
		return () => observer.disconnect();
	}, [canAutoLoad, loadMore, shown]);

	return (
		<div
			ref={sentinelRef}
			className="d-flex flex-wrap align-items-center justify-content-between gap-2 px-3 py-2 border-top small text-body-secondary"
		>
			<span aria-live="polite">
				Showing {shown}&nbsp;of&nbsp;{total}&nbsp;{noun}
			</span>
			{error ? (
				<span className="d-flex align-items-center gap-2 text-danger-emphasis">
					<span role="alert">{error}</span>
					<button
						type="button"
						className="btn btn-sm btn-outline-danger"
						onClick={loadMore}
					>
						Retry
					</button>
				</span>
			) : loading ? (
				<span className="d-flex align-items-center gap-2" role="status">
					<span
						className="spinner-border spinner-border-sm"
						aria-hidden="true"
					/>
					Loading more&hellip;
				</span>
			) : hasMore ? (
				<button
					type="button"
					className="btn btn-sm btn-outline-secondary"
					onClick={loadMore}
					disabled={paused}
				>
					Load more
				</button>
			) : (
				shown > 0 && <span>You&apos;ve reached the end</span>
			)}
		</div>
	);
};

export default LoadMoreFooter;
