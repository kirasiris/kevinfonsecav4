"use client";
import { Suspense } from "react";
import Link from "next/link";
import LocalDate from "@/components/global/localdate";
import ParseHtml from "@/layout/parseHtml";
import ExportModal from "@/components/global/exportmodal";
import ReportModal from "@/components/global/reportmodal";
import { Avatar, toComment } from "@/components/global/commentbox";
import { useResolved } from "@/helpers/useresolved";

const ThreadLinksSkeleton = () => {
	return (
		<span className="placeholder-glow" aria-hidden="true">
			<span
				className="btn btn-secondary btn-sm disabled placeholder"
				style={{ width: "10.5rem" }}
			/>
		</span>
	);
};

const ThreadLinks = ({ original, parent }) => {
	const resolvedOriginal = useResolved(original);
	const resolvedParent = useResolved(parent);

	if (!resolvedOriginal && !resolvedParent) return null;

	return (
		<div className="d-flex flex-wrap gap-2">
			{resolvedParent && (
				<Link
					href={resolvedParent.href}
					className="btn btn-outline-secondary btn-sm"
				>
					<i className="fa-solid fa-arrow-turn-up me-1" aria-hidden />
					{`In reply to ${resolvedParent.name}`}
				</Link>
			)}
			{resolvedOriginal && (
				<Link href={resolvedOriginal.href} className="btn btn-secondary btn-sm">
					Return to original post
				</Link>
			)}
		</div>
	);
};

const CommentArticle = ({ object = {}, original = null, parent = null }) => {
	const comment = toComment(object);
	const target = object?.resourceId?.title;
	const profileHref =
		comment.userId && comment.username
			? `/profile/${comment.userId}/${comment.username}`
			: null;

	return (
		<article className={`${object?._id} card mb-4`}>
			<div className="card-body">
				<div className="d-flex align-items-center gap-3 mb-3">
					<div className="flex-shrink-0">
						<Avatar name={comment.name} src={comment.avatarUrl} size={56} />
					</div>
					<div style={{ minWidth: 0 }}>
						<div className="d-flex flex-wrap align-items-center gap-2">
							{profileHref ? (
								<Link href={profileHref} className="fw-semibold">
									{comment.name}
								</Link>
							) : (
								<span className="fw-semibold">{comment.name}</span>
							)}
							{comment.isRegistered ? (
								<span className="badge bg-primary-subtle text-primary-emphasis">
									<i className="fa-solid fa-check me-1" aria-hidden />
									registered
								</span>
							) : (
								<span className="badge bg-secondary-subtle text-secondary-emphasis">
									guest
								</span>
							)}
						</div>
						<small className="d-block text-body-secondary text-truncate">
							<LocalDate value={object?.createdAt} />
							{target && ` · on ${target}`}
						</small>
					</div>
				</div>
				{comment.locked ? (
					<p className="text-body-secondary fst-italic mb-0">
						<i className="fa-solid fa-lock me-1" aria-hidden />
						This comment is encrypted or password protected.
					</p>
				) : (
					<ParseHtml text={object?.text} classList="text-break" />
				)}
			</div>
			<div className="card-footer d-flex flex-wrap align-items-center gap-2">
				<Suspense fallback={<ThreadLinksSkeleton />}>
					<ThreadLinks original={original} parent={parent} />
				</Suspense>
				<div className="d-flex align-items-center gap-2 ms-auto">
					<ExportModal
						linkToShare={`/comment/${object?._id}/${object?.slug}`}
						object={object}
					/>
					<ReportModal
						resourceId={object?._id}
						postType="comment"
						onModel="Comment"
					/>
				</div>
			</div>
		</article>
	);
};

export default CommentArticle;
