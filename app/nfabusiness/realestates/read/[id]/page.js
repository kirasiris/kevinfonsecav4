import Image from "next/image";
import { notFound } from "next/navigation";
import { formatDateWithoutTime } from "befree-utilities";
import { fetchurl, getAuthTokenOnServer } from "@/helpers/setTokenOnServer";
import ParseHtml from "@/layout/parseHtml";
import Map from "@/components/global/map";
import Gallery from "@/components/nfabusiness/realestates/gallery";
import { getGlobalData } from "@/helpers/globalData";
import RealEstatesMediaManager from "@/components/nfabusiness/realestates/realestatesmediamanager";

async function getRealEstate(params) {
	const res = await fetchurl(`/global/realestates${params}`, "GET", "no-cache");
	if (!res.success) notFound();
	return res;
}

const ReadRealEstate = async ({ params, searchParams }) => {
	const awtdParams = await params;
	const awtdSearchParams = await searchParams;
	const token = await getAuthTokenOnServer();
	const { auth } = await getGlobalData();
	const realestate = await getRealEstate(`/${awtdParams.id}`);

	return (
		<div className="container-fluid px-0">
			<div className="row">
				<div className="col-lg-10">
					<Gallery objects={realestate?.data?.files?.extras} />
					<div className="card rounded-0 mb-3">
						<div className="card-header">
							{realestate?.data?.title || "Untitled"}
						</div>
						<div className="card-body">
							<ParseHtml text={realestate?.data?.text} />
						</div>
					</div>
					<div className="card rounded-0 mb-3">
						<div className="card-header">Property details</div>
						<div className="card-body">
							<div className="row">
								<div className="col text-center">
									<i aria-hidden className="fa-solid fa-bed fa-2x" />
									<p className="mb-0">{realestate?.data?.bedrooms}</p>
									<p className="mb-0">Bedrooms</p>
								</div>
								<div className="col text-center">
									<i aria-hidden className="fa-solid fa-bath fa-2x" />
									<p className="mb-0">{realestate?.data?.bathrooms}</p>
									<p className="mb-0">Bathrooms</p>
								</div>
								<div className="col text-center">
									<i aria-hidden className="fa-solid fa-bath fa-2x" />
									<p className="mb-0">{realestate?.data?.squarefeet}</p>
									<p className="mb-0">Sq Ft</p>
								</div>
								<div className="col text-center">
									<i aria-hidden className="fa-solid fa-bath fa-2x" />
									<p className="text-capitalize mb-0">
										{realestate?.data?.buldingType}
									</p>
									<p className="mb-0">Type</p>
								</div>
							</div>
						</div>
					</div>
					<div className="card rounded-0 mb-3">
						<div className="card-header">Amenities</div>
						<div className="card-body">
							<ul
								className="d-flex flex-wrap"
								style={{
									maxHeight: "calc(1.5rem * 5 + 1rem)", // roughly height for 5 items
									flexDirection: "column",
									alignContent:
										realestate?.data?.amenities?.length > 10
											? "space-between"
											: "space-evenly",
								}}
							>
								{realestate?.data?.amenities?.map((ameniti, index) => (
									<li
										key={index}
										className="text-capitalize"
										style={{ width: "13rem" }}
									>
										{ameniti.split("-").join(" ")}
									</li>
								))}
							</ul>
						</div>
					</div>
					<RealEstatesMediaManager
						auth={auth}
						token={token}
						object={realestate?.data}
						objects={realestate?.data?.files?.extras}
						searchParams={awtdSearchParams}
					/>
					<Map object={realestate?.data} />
				</div>
				<div className="col-xl-2 col-lg-2 col-md-2 col-sm-12 col-xs-12 d-none d-sm-none d-md-none d-lg-block dm-xl-block">
					<figure className="mb-3 bg-dark">
						<Image
							className="img-fluid p-3"
							src={
								realestate?.data?.files?.avatar?.location?.secure_location ||
								`https://source.unsplash.com/random/1200x900`
							}
							alt={`${realestate?.data?.files?.avatar?.location?.filename}'s featured image`}
							width={415}
							height={363}
							priority
						/>
					</figure>
					<div className="card rounded-0 mb-3">
						<div className="card-header">Property Information</div>
						<div className="card-body p-0">
							<ul className="list-group list-unstyled">
								<li className="d-flex justify-content-between list-group-item border-0 border-bottom rounded-0">
									<span>P. ID</span>
									<span>{realestate?.data?._id}</span>
								</li>
								<li className="d-flex justify-content-between list-group-item border-0 border-bottom rounded-0">
									<span>Type</span>
									<span className="text-capitalize">
										{realestate?.data?.buldingType}
									</span>
								</li>
								<li className="d-flex justify-content-between list-group-item border-0 border-bottom rounded-0">
									<span>Status</span>
									<span className="text-capitalize">
										{realestate?.data?.status}
									</span>
								</li>
								<li className="d-flex justify-content-between list-group-item border-0 border-bottom rounded-0">
									<span>Listed</span>
									<span>
										{formatDateWithoutTime(realestate?.data?.createdAt)}
									</span>
								</li>
								<li className="d-flex justify-content-between list-group-item border-0 rounded-0">
									<span>R. S. Agent</span>
									<span>{realestate?.data?.user?.name}</span>
								</li>
								<li className="d-flex justify-content-between list-group-item border-0 rounded-0">
									<span>Managed by</span>
									<span>{realestate?.data?.resourceId?.title}</span>
								</li>
							</ul>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
};

export default ReadRealEstate;
