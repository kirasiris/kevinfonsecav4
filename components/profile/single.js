"use client";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import Loading from "@/app/profile/loading";

const UrlToProfileContainer = ({ object = {}, children }) => {
	return (
		<Link
			href={{
				pathname: `/profile/${object?._id}/${object?.username}`,
				query: {
					page: 1,
					limit: 50,
					sort: `-createdAt`,
				},
			}}
		>
			{children}
		</Link>
	);
};

const Single = ({
	object = {},
	imageWidth = "500",
	imageHeight = "320",
	isSingle = true,
}) => {
	return (
		<Suspense fallback={<Loading />}>
			{isSingle ? (
				<article className="col-lg-3 mb-3">
					<div className="border border-1">
						<UrlToProfileContainer object={object}>
							<div
								className="widget-header"
								style={{
									background: `url(${
										object?.files?.cover?.location?.secure_location ||
										`https://picsum.photos/${imageWidth}/${imageHeight}?blur`
									})`,
								}}
							></div>
						</UrlToProfileContainer>
						<div className="widget-body text-center">
							<UrlToProfileContainer object={object}>
								<Image
									src={
										object?.files?.avatar?.location?.secure_location ||
										`https://picsum.photos/${imageWidth}/${imageHeight}?blur`
									}
									className="widget-img img-circle img-border"
									alt={`${object?.username || "Username"}'s profile's picture`}
									width={imageWidth}
									height={imageHeight}
									style={{
										objectFit: "cover",
									}}
								/>
							</UrlToProfileContainer>
							<UrlToProfileContainer object={object}>
								<h4 className="m-0">{object?.username || "Username"}</h4>
							</UrlToProfileContainer>
							<p className="m-0">{object?.name || "Name"}</p>
							<div className="py-1">
								{object?.social?.facebook && (
									<a
										className="btn-light btn-sm"
										href={`${object?.social?.facebook}`}
										title={`${object?.username || "Username"}'s Facebook`}
										data-original-title="Facebook"
									>
										<i className="fa-brands fa-facebook" aria-hidden="true" />
									</a>
								)}
								{object?.social?.twitter && (
									<a
										className="btn-light btn-sm"
										href={`${object?.social?.twitter}`}
										title={`${object?.username || "Username"}'s X`}
										data-original-title="Twitter"
									>
										<i className="fa-brands fa-twitter" aria-hidden="true" />
									</a>
								)}
								{object?.email && (
									<a
										className="btn-light btn-sm"
										href={`mailto:${object?.email}`}
										title={`${object?.username || "Username"}'s email`}
										data-original-title="Email"
									>
										<i className="fa fa-envelope" aria-hidden="true" />
									</a>
								)}
							</div>
						</div>
					</div>
				</article>
			) : (
				<div className="border border-1">
					<div
						className="widget-header"
						style={{
							background: `url(${
								object?.files?.cover?.location?.secure_location ||
								`https://picsum.photos/${imageWidth}/${imageHeight}?blur`
							})`,
						}}
					/>
					<div className="widget-body text-center">
						<Image
							src={
								object?.files?.avatar?.location?.secure_location ||
								`https://picsum.photos/${imageWidth}/${imageHeight}?blur`
							}
							className="widget-img img-circle img-border"
							alt={`${object?.username || "Username"}'s profile's picture`}
							width={imageWidth}
							height={imageHeight}
							style={{
								objectFit: "cover",
							}}
						/>
						<h4 className="m-0">{object?.username || "Username"}</h4>
						<p className="m-0">{object?.name || "Name"}</p>
					</div>
				</div>
			)}
		</Suspense>
	);
};

export default Single;
