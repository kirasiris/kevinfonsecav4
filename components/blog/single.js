"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import LocalDate from "@/components/global/localdate";

const Single = ({
	object = {},
	fullWidth = false,
	imageWidth = "415",
	imageHeight = "207",
}) => {
	const [imageLoaded, setImageLoaded] = useState(false);

	return (
		<article className={`${object?._id} ${fullWidth ? "col" : "col-lg-6"}`}>
			<div className={`card ${object?.featured && "text-bg-dark"} mb-4`}>
				<Link
					href={`/blog/${object?._id}/${object?.category?._id}/${object?.category?.slug}/${object?.slug}`}
					className="d-block position-relative placeholder-glow"
				>
					{!imageLoaded && (
						<span
							className="placeholder card-img-top position-absolute top-0 start-0 h-100"
							aria-hidden="true"
						/>
					)}
					<Image
						src={
							object?.files?.avatar?.location.secure_location ||
							`https://picsum.photos/${imageWidth}/${imageHeight}?blur`
						}
						className="card-img-top position-relative object-fit-cover"
						alt={`${object?.title || "Untitled"}'s featured image`}
						width={imageWidth}
						height={imageHeight}
						onLoad={() => setImageLoaded(true)}
						onError={() => setImageLoaded(true)}
					/>
				</Link>
				<div className="card-body">
					<div className="small">
						<LocalDate value={object.createdAt} />
					</div>
					<h2 className="card-title">
						<Link
							href={`/blog/${object?._id}/${object?.category?._id}/${object?.category?.slug}/${object?.slug}`}
						>
							{object?.title || "Untitled"}
						</Link>
					</h2>
					<hr />
					<Link
						href={`/blog/${object?._id}/${object?.category?._id}/${object?.category?.slug}/${object?.slug}`}
						className="btn btn-sm btn-secondary"
					>
						Read&nbsp;more
					</Link>
				</div>
			</div>
		</article>
	);
};

export default Single;
