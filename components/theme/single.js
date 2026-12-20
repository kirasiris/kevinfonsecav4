"use client";
import { useState } from "react";
import Image from "next/image";

const Single = ({ object = {} }) => {
	const [imageLoaded, setImageLoaded] = useState(false);

	return (
		<article className={`${object?._id} col-lg-4 mb-4`}>
			<a
				href={`${process.env.NEXT_PUBLIC_ARMED_CODELLC_URL}/theme/${object?._id}/${object?.category?._id}/${object?.category?.slug}/${object?.slug}`}
				target="_blank"
				rel="noreferrer noopener"
				className="d-block position-relative placeholder-glow"
			>
				<Image
					src={
						object?.files?.avatar?.location?.secure_location ||
						`https://picsum.photos/1200/900?blur`
					}
					className="img-thumbnail"
					alt={`${object?.title || "Untitled"}'s featured image`}
					width={`1200`}
					height={`900`}
					onLoad={() => setImageLoaded(true)}
					onError={() => setImageLoaded(true)}
				/>
				{/* Painted over the image: img-thumbnail has its own background, so a placeholder behind it would never show. */}
				{!imageLoaded && (
					<span
						className="placeholder position-absolute top-0 start-0 w-100 h-100 rounded"
						aria-hidden="true"
					/>
				)}
			</a>
		</article>
	);
};

export default Single;
