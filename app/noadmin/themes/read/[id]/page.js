import { Suspense } from "react";
import { notFound } from "next/navigation";
import Image from "next/image";
import showdown from "showdown";
import base64 from "base-64";
import ParseHtml from "@/layout/parseHtml";
import { fetchurl, getAuthTokenOnServer } from "@/helpers/setTokenOnServer";
import { getGlobalData } from "@/helpers/globalData";
import ThemesMediaManager from "@/components/noadmin/themes/themesmediamanager";

async function getTheme(params) {
	const res = await fetchurl(`/global/themes${params}`, "GET", "no-cache");
	if (!res.success) notFound();
	return res;
}

async function getReadMe(repoName) {
	const response = await fetch(
		`https://api.github.com/repos/kirasiris/${repoName}/contents/README.md`,
		{
			method: "GET",
			accept: "application/vnd.github+json",
			headers: {
				Authorization: process.env.NEXT_PUBLIC_GITHUB_TOKEN,
			},
			cache: "no-store",
		},
	)
		.then(async (res) => {
			if (!res.ok) {
				// check if there was JSON
				const contentType = res.headers.get("Content-Type");
				if (contentType && contentType.includes("application/json")) {
					// return a rejected Promise that includes the JSON
					return res.json().then((json) => Promise.reject(json));
				}
				// no JSON, just throw an error
				throw new Error("Something went horribly wrong 💩");
			}
			return res.json();
		})
		.then((data) => data)
		.catch((err) => {
			console.log(err);
			if (err.name === "AbortError") {
				console.log("successfully aborted");
			} else {
				// handle error
				console.log("Error coming from setTokenOnServer file", err);
				return (err.message = "VGhpcyBpcyBhIHByaXZhdGUgcmVwb3NpdG9yeQ==");
			}
		});
	return response;
}

const readMEDecoder = (text) => {
	const converter = new showdown.Converter();
	const readMEContentBase64 = base64.decode(text);
	const textConverted = converter.makeHtml(readMEContentBase64);
	return textConverted;
};

const ReadMeCard = ({ children }) => {
	return (
		<div className="card mb-4">
			<div className="card-header">ReadMe.md</div>
			<div className="card-body">{children}</div>
		</div>
	);
};

const ReadMeSkeleton = () => {
	return (
		<ReadMeCard>
			<span className="visually-hidden" role="status">
				Loading ReadMe...
			</span>
			<div className="placeholder-glow" aria-hidden="true">
				{["col-7", "col-12", "col-10", "col-12", "col-6"].map((width, i) => (
					<span key={i} className={`placeholder d-block mb-2 ${width}`} />
				))}
			</div>
		</ReadMeCard>
	);
};

// "#" marks a private repository: there is nothing to fetch from GitHub.
const ThemeReadMe = async ({ repoName }) => {
	if (repoName === "#") {
		const readme = readMEDecoder("VGhpcyBpcyBhIHByaXZhdGUgcmVwb3NpdG9yeQ==");
		return <ReadMeCard>{readme.replace(/<\/?[^>]+(>|$)/g, "")}</ReadMeCard>;
	}
	const readMeResponse = await getReadMe(repoName);
	const readme = readMEDecoder(
		readMeResponse?.content || "Tm8gcmVhZE1FIGZpbGU=",
	);
	return (
		<ReadMeCard>
			<ParseHtml text={readme} />
		</ReadMeCard>
	);
};

const ReadTheme = async ({ params, searchParams }) => {
	const awtdParams = await params;
	const awtdSearchParams = await searchParams;

	const token = await getAuthTokenOnServer();
	const { auth } = await getGlobalData();

	const theme = await getTheme(`/${awtdParams.id}`);

	return (
		<div className="container-fluid px-0">
			<div className="row">
				<div className="col-lg-12">
					<article>
						{/* HERE GOES THE FIGURE */}
						<div className="row">
							<div className="col">
								<figure className="mb-4">
									<Image
										className="img-fluid"
										src={
											theme?.data?.files?.avatar?.location?.secure_location ||
											`https://picsum.photos/1200/900?blur`
										}
										alt={`${theme?.data?.files?.avatar?.location?.fileName}'s featured image`}
										width={1200}
										height={900}
										priority
									/>
								</figure>
							</div>
							<div className="col">
								<ThemesMediaManager
									auth={auth}
									token={token}
									object={theme?.data}
									objects={theme?.data?.files?.extras}
									searchParams={awtdSearchParams}
								/>
							</div>
						</div>
						<section className="mb-5">
							<ParseHtml text={theme.data.text} />
							<Suspense fallback={<ReadMeSkeleton />}>
								<ThemeReadMe repoName={theme.data.github_readme} />
							</Suspense>
						</section>
					</article>
				</div>
			</div>
		</div>
	);
};

export default ReadTheme;
