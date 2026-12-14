"use client";
import Link from "next/link";
import LocalDate from "@/components/global/localdate";
import { Avatar, toComment } from "@/components/global/commentbox";
import { toExcerpt } from "@/helpers/comments";

const Single = ({ object = {} }) => {
	const comment = toComment(object);
	const href = `/comment/${object?._id}/${object?.slug || "untitled"}`;
	const target = object?.resourceId?.title;

	return (
		<article className={`${object?._id} card mb-3`}>
			<div className="card-body d-flex gap-3">
				<div className="flex-shrink-0">
					<Avatar name={comment.name} src={comment.avatarUrl} size={48} />
				</div>
				<div className="flex-grow-1" style={{ minWidth: 0 }}>
					<div className="d-flex flex-wrap align-items-center gap-2 small">
						<span className="fw-semibold">{comment.name}</span>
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
						{comment.parentId && (
							<span className="badge bg-secondary-subtle text-secondary-emphasis">
								<i className="fa-solid fa-reply me-1" aria-hidden />
								reply
							</span>
						)}
						<span className="text-body-secondary">
							<LocalDate value={object?.createdAt} />
						</span>
					</div>
					<h2 className="h5 mt-1 mb-1 text-break">
						<Link href={href}>{comment.title || "Untitled"}</Link>
					</h2>
					{comment.locked ? (
						<p className="text-body-secondary fst-italic mb-0">
							<i className="fa-solid fa-lock me-1" aria-hidden />
							This comment is encrypted or password protected.
						</p>
					) : (
						<p className="mb-0 text-break">{toExcerpt(object?.text, 240)}</p>
					)}
				</div>
			</div>
			<div className="card-footer d-flex justify-content-between align-items-center gap-2">
				<small className="text-body-secondary text-truncate">
					{target ? `On ${target}` : ""}
				</small>
				<Link href={href} className="btn btn-sm btn-secondary text-nowrap">
					Read&nbsp;more
				</Link>
			</div>
		</article>
	);
};

export default Single;
