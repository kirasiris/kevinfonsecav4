"use client";
import { useEffect, useId, useRef, useState } from "react";
import IssueComposer from "./issuecomposer";

const COLUMN_STYLE = {
	flex: "1 0 15.5rem",
	maxWidth: "24rem",
	scrollSnapAlign: "start",
};

const PRELOAD_MARGIN = "0px 0px 240px 0px";

const EMPTY_TEXT = {
	published: "No issues",
	draft: "No drafts",
	trash: "Trash is empty",
};

const IssueColumn = ({
	column = {},
	state = {},
	view = "published",
	paused = false,
	draggingKey = null,
	canDrop = false,
	dropIndex = null,
	canCompose = true,
	composeBlockedReason = "",
	onCreate = async () => {},
	onLoadMore = () => {},
	onRetry = () => {},
	onDragOverIndex = () => {},
	onDragLeaveColumn = () => {},
	onDropAt = () => {},
	renderIssue = () => null,
}) => {
	const titleId = useId();
	const scrollRef = useRef(null);
	const listRef = useRef(null);
	const sentinelRef = useRef(null);
	const addButtonRef = useRef(null);
	const wasComposingRef = useRef(false);
	const [composing, setComposing] = useState(false);
	const {
		items = [],
		total = null,
		hasMore = false,
		status = "idle",
		error = "",
	} = state;
	const loadedCount = items.length;
	const canLoad = hasMore && status === "idle" && !paused;

	useEffect(() => {
		if (!composing && wasComposingRef.current) addButtonRef.current?.focus();
		wasComposingRef.current = composing;
	}, [composing]);

	useEffect(() => {
		const root = scrollRef.current;
		const target = sentinelRef.current;
		if (!canLoad || !root || !target) return;
		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting))
					onLoadMore(column.id);
			},
			{ root, rootMargin: PRELOAD_MARGIN },
		);
		observer.observe(target);
		return () => observer.disconnect();
	}, [canLoad, column.id, loadedCount, onLoadMore]);

	const indexAt = (clientY) => {
		const cards = Array.from(
			listRef.current?.querySelectorAll(":scope > [data-issue-key]") || [],
		).filter((node) => node.dataset.issueKey !== draggingKey);
		const below = cards.findIndex((node) => {
			const rect = node.getBoundingClientRect();
			return clientY < rect.top + rect.height / 2;
		});
		return below === -1 ? cards.length : below;
	};

	const handleDragOver = (e) => {
		if (!draggingKey || !canDrop) return;
		e.preventDefault();
		e.dataTransfer.dropEffect = "move";
		const index = indexAt(e.clientY);
		if (index !== dropIndex) onDragOverIndex(column.id, index);
	};

	const handleDragLeave = (e) => {
		if (e.currentTarget.contains(e.relatedTarget)) return;
		onDragLeaveColumn(column.id);
	};

	const handleDrop = (e) => {
		if (!draggingKey || !canDrop) return;
		e.preventDefault();
		onDropAt(column.id, indexAt(e.clientY));
	};

	const isDropTarget = canDrop && dropIndex !== null;
	const others = items.filter((issue) => issue.__key !== draggingKey);
	let position = -1;
	const cards = items.map((issue, index) => {
		if (issue.__key !== draggingKey) position += 1;
		const isOther = issue.__key !== draggingKey;
		return renderIssue(issue, index, {
			dropBefore: isDropTarget && isOther && dropIndex === position,
			dropAfter:
				isDropTarget &&
				isOther &&
				dropIndex === others.length &&
				position === others.length - 1,
		});
	});

	const countLabel = total ?? (status === "error" ? "-" : "...");
	const isEmpty = loadedCount === 0 && !hasMore && status === "idle";

	return (
		<section
			className={`position-relative d-flex flex-column rounded-3 border bg-body-tertiary ${isDropTarget ? "border-primary" : ""}`}
			style={COLUMN_STYLE}
			aria-labelledby={titleId}
			onDragEnter={handleDragOver}
			onDragOver={handleDragOver}
			onDragLeave={handleDragLeave}
			onDrop={handleDrop}
		>
			<header className="d-flex align-items-start gap-2 px-3 pt-3 pb-2">
				<span
					aria-hidden
					className="flex-shrink-0 rounded-circle"
					style={{
						width: "0.75rem",
						height: "0.75rem",
						marginTop: "0.3rem",
						border: `2px solid ${column.color}`,
						backgroundColor: `${column.color}26`,
					}}
				/>
				<div style={{ minWidth: 0 }}>
					<h2
						id={titleId}
						className="h6 fw-semibold mb-0 d-flex align-items-center gap-2"
					>
						{column.label}
						<span className="badge rounded-pill border text-body-secondary fw-normal">
							{countLabel}
							<span className="visually-hidden"> issues</span>
						</span>
					</h2>
					<p className="small text-body-secondary mb-0">{column.description}</p>
				</div>
			</header>

			<div ref={scrollRef} className="flex-grow-1 overflow-y-auto px-2 pb-2">
				<ul
					ref={listRef}
					className="list-unstyled d-flex flex-column gap-2 mb-0 pt-1"
					aria-label={`${column.label} issues`}
				>
					{cards}
				</ul>
				{isEmpty && (
					<p
						className={`small text-center rounded-2 border py-4 mb-0 ${isDropTarget ? "border-primary text-primary" : "text-body-secondary"}`}
						style={{ borderStyle: "dashed" }}
					>
						{isDropTarget
							? "Drop it here"
							: EMPTY_TEXT[view] || EMPTY_TEXT.published}
					</p>
				)}
				<div ref={sentinelRef} aria-hidden="true" style={{ height: "1px" }} />
				{status === "loading" && (
					<div
						className="d-flex justify-content-center align-items-center gap-2 small text-body-secondary py-3"
						role="status"
					>
						<span
							className="spinner-border spinner-border-sm"
							aria-hidden="true"
						/>
						Loading issues...
					</div>
				)}
				{status === "error" && (
					<div
						className="alert alert-danger small d-flex align-items-center justify-content-between gap-2 py-2 px-2 mt-2 mb-0"
						role="alert"
					>
						<span>{error}</span>
						<button
							type="button"
							className="btn btn-outline-danger btn-sm"
							onClick={() => onRetry(column.id)}
						>
							Retry
						</button>
					</div>
				)}
			</div>

			{canCompose && (
				<footer className="px-2 pb-2">
					{composing ? (
						<IssueComposer
							columnLabel={column.label}
							blockedReason={composeBlockedReason}
							onCreate={(fields) => onCreate(column.id, fields)}
							onClose={() => setComposing(false)}
						/>
					) : (
						<button
							ref={addButtonRef}
							type="button"
							className="btn btn-link btn-sm w-100 text-start text-body-secondary text-decoration-none"
							onClick={() => setComposing(true)}
						>
							<i aria-hidden className="fa-solid fa-plus me-2" />
							Add item
							<span className="visually-hidden"> to {column.label}</span>
						</button>
					)}
				</footer>
			)}
		</section>
	);
};

export default IssueColumn;
