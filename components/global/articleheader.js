"use client";
import Link from "next/link";
import LocalDate from "@/components/global/localdate";

const ArticleHeader = ({ object = {}, url = `#!` }) => {
	return (
		<div className="mb-3">
			<h1>{object?.data?.title}</h1>
			<div className="text-muted fst-italic mb-2">
				Posted&nbsp;on&nbsp;
				<LocalDate value={object?.data?.createdAt} />
				{object?.data?.user?.username && (
					<>
						&nbsp;by&nbsp;
						{object?.data?.user?.username}
					</>
				)}
			</div>
			{object?.data?.category && (
				<Link
					href={{
						pathname: url,
						query: {
							page: 1,
							limit: 10,
						},
					}}
					className="badge bg-secondary text-decoration-none link-light"
				>
					{object?.data?.category?.title}
				</Link>
			)}
		</div>
	);
};

export default ArticleHeader;
