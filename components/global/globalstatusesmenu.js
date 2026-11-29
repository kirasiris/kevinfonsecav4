"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const AdminStatusesMenu = ({
	allLink = "",
	publishedLink = "",
	draftLink = "",
	scheduledLink = "",
	trashedLink = "",
	filledLink = "",
	categoriesLink = "",
	categoryType = "",
	pendingLink = "",
	fbiDeniedLink = "",
	acquiredLink = "",
	disposedLink = "",
	activatedLink = "",
	disactivatedLink = "",
}) => {
	const pathname = usePathname();

	const isActive = (path = "") => {
		return pathname === path ? "active" : "btn-link";
	};

	return (
		<div className="admin-statuses-menu mb-1">
			{allLink !== "" && allLink !== undefined && allLink !== null && (
				<Link
					href={{
						pathname: allLink,
						query: { page: 1, limit: 10, sort: `-createdAt` },
					}}
					className={`btn ${isActive(allLink)} btn-sm`}
				>
					All
				</Link>
			)}
			{publishedLink !== "" &&
				publishedLink !== undefined &&
				publishedLink !== null && (
					<Link
						href={{
							pathname: publishedLink,
							query: { page: 1, limit: 10, sort: `-createdAt` },
						}}
						className={`btn ${isActive(publishedLink)} btn-sm`}
					>
						Published
					</Link>
				)}
			{draftLink !== "" && draftLink !== undefined && draftLink !== null && (
				<Link
					href={{
						pathname: draftLink,
						query: { page: 1, limit: 10, sort: `-createdAt` },
					}}
					className={`btn ${isActive(draftLink)} btn-sm`}
				>
					Draft
				</Link>
			)}
			{scheduledLink !== "" &&
				scheduledLink !== undefined &&
				scheduledLink !== null && (
					<Link
						href={{
							pathname: scheduledLink,
							query: { page: 1, limit: 10, sort: `-createdAt` },
						}}
						className={`btn ${isActive(scheduledLink)} btn-sm`}
					>
						Scheduled
					</Link>
				)}
			{trashedLink !== "" &&
				trashedLink !== undefined &&
				trashedLink !== null && (
					<Link
						href={{
							pathname: trashedLink,
							query: { page: 1, limit: 10, sort: `-createdAt` },
						}}
						className={`btn ${isActive(trashedLink)} btn-sm`}
					>
						Trashed
					</Link>
				)}
			{filledLink !== "" && filledLink !== undefined && filledLink !== null && (
				<Link
					href={{
						pathname: filledLink,
						query: { page: 1, limit: 10, sort: `-createdAt` },
					}}
					className={`btn ${isActive(filledLink)} btn-sm`}
				>
					Filled Out
				</Link>
			)}
			{categoriesLink !== "" &&
				categoriesLink !== undefined &&
				categoriesLink !== null &&
				categoryType !== "" &&
				categoryType !== undefined &&
				categoryType !== null && (
					<Link
						href={{
							pathname: categoriesLink,
							query: { page: 1, limit: 10, categoryType: categoryType },
						}}
						className="btn btn-link btn-sm border-1 border-secondary"
					>
						Categories
					</Link>
				)}
			{pendingLink !== "" &&
				pendingLink !== undefined &&
				pendingLink !== null && (
					<Link
						href={{
							pathname: pendingLink,
							query: { page: 1, limit: 10, sort: `-createdAt` },
						}}
						className={`btn ${isActive(pendingLink)} btn-sm`}
					>
						Pending
					</Link>
				)}
			{fbiDeniedLink !== "" &&
				fbiDeniedLink !== undefined &&
				fbiDeniedLink !== null && (
					<Link
						href={{
							pathname: fbiDeniedLink,
							query: { page: 1, limit: 10, sort: `-createdAt` },
						}}
						className={`btn ${isActive(fbiDeniedLink)} btn-sm`}
					>
						Denied
					</Link>
				)}
			{acquiredLink !== "" &&
				acquiredLink !== undefined &&
				acquiredLink !== null && (
					<Link
						href={{
							pathname: acquiredLink,
							query: { page: 1, limit: 10, sort: `-createdAt` },
						}}
						className={`btn ${isActive(acquiredLink)} btn-sm`}
					>
						Acquired
					</Link>
				)}
			{disposedLink !== "" &&
				disposedLink !== undefined &&
				disposedLink !== null && (
					<Link
						href={{
							pathname: disposedLink,
							query: { page: 1, limit: 10, sort: `-createdAt` },
						}}
						className={`btn ${isActive(disposedLink)} btn-sm`}
					>
						Disposed
					</Link>
				)}
			{activatedLink !== "" &&
				activatedLink !== undefined &&
				activatedLink !== null && (
					<Link
						href={{
							pathname: activatedLink,
							query: { page: 1, limit: 10, sort: `-createdAt` },
						}}
						className={`btn ${isActive(activatedLink)} btn-sm`}
					>
						Active
					</Link>
				)}
			{disactivatedLink !== "" &&
				disactivatedLink !== undefined &&
				disactivatedLink !== null && (
					<Link
						href={{
							pathname: disactivatedLink,
							query: { page: 1, limit: 10, sort: `-createdAt` },
						}}
						className={`btn ${isActive(disactivatedLink)} btn-sm`}
					>
						Inactive
					</Link>
				)}
		</div>
	);
};

export default AdminStatusesMenu;
