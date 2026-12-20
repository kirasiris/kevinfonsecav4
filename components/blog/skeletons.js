const range = (count) => Array.from({ length: count }, (_, index) => index);

const TITLE_WIDTHS = ["col-8", "col-5"];

const ARTICLE_PARAGRAPHS = [
	["col-12", "col-12", "col-11", "col-7"],
	["col-12", "col-10", "col-12", "col-9", "col-4"],
	["col-12", "col-11", "col-6"],
];

const CATEGORY_WIDTHS = ["col-7", "col-5", "col-8", "col-4", "col-6"];

export const HeaderSkeleton = ({ lines = 1, description = true }) => {
	return (
		<header className="bg-secondary border-bottom py-5 mb-4" aria-hidden="true">
			<div className="container">
				<div className="row my-5">
					<div className="col-lg-12">
						<div className="text-white text-center placeholder-glow">
							<h1 className="fw-bolder display-1">
								{TITLE_WIDTHS.slice(0, lines).map((width) => (
									<span key={width} className={`placeholder ${width}`} />
								))}
							</h1>
							{description && (
								<p className="lead mb-0">
									<span className="placeholder col-6" />
								</p>
							)}
						</div>
					</div>
				</div>
			</div>
		</header>
	);
};

export const BlogCardSkeleton = ({
	fullWidth = false,
	featured = false,
	imageHeight = "207",
}) => {
	return (
		<div className={fullWidth ? "col" : "col-lg-6"} aria-hidden="true">
			<div className={`card mb-4${featured ? " text-bg-dark" : ""}`}>
				<div className="placeholder-glow">
					<span
						className="placeholder card-img-top d-block"
						style={{ height: `${imageHeight}px` }}
					/>
				</div>
				<div className="card-body placeholder-glow">
					<div className="small">
						<span className="placeholder col-3" />
					</div>
					<h2 className="card-title">
						<span className="placeholder col-11" />
						{!fullWidth && <span className="placeholder col-7" />}
					</h2>
					<hr />
					<span
						className="btn btn-sm btn-secondary disabled placeholder"
						style={{ width: "6rem" }}
					/>
				</div>
			</div>
		</div>
	);
};

export const BlogGridSkeleton = ({ count = 10 }) => {
	return (
		<>
			<span className="visually-hidden" role="status">
				Loading articles...
			</span>
			{range(count).map((index) => (
				<BlogCardSkeleton key={index} />
			))}
		</>
	);
};

export const BlogListSkeleton = ({ count = 10 }) => {
	return (
		<>
			<BlogCardSkeleton fullWidth featured />
			<div className="row">
				<BlogGridSkeleton count={count} />
			</div>
		</>
	);
};

export const BlogArticleSkeleton = ({ image = true }) => {
	return (
		<>
			<span className="visually-hidden" role="status">
				Loading article...
			</span>
			<article className="placeholder-glow" aria-hidden="true">
				<div className="mb-3">
					<h1>
						<span className="placeholder col-10" />
					</h1>
					<div className="text-muted fst-italic mb-2">
						<span className="placeholder col-4" />
					</div>
					<span
						className="badge bg-secondary placeholder"
						style={{ width: "4.5rem" }}
					>
						&nbsp;
					</span>
				</div>
				{image && (
					<figure className="mb-4">
						<span
							className="placeholder d-block w-100"
							style={{ aspectRatio: "4 / 3" }}
						/>
					</figure>
				)}
				<section className="mb-5">
					{ARTICLE_PARAGRAPHS.map((lines, paragraph) => (
						<p key={paragraph}>
							{lines.map((width, line) => (
								<span key={line} className={`placeholder ${width}`} />
							))}
						</p>
					))}
				</section>
			</article>
		</>
	);
};

export const QuoteSkeleton = () => {
	return (
		<>
			<span className="visually-hidden">Loading...</span>
			<figure className="m-0 placeholder-glow" aria-hidden="true">
				<blockquote className="blockquote m-0">
					<p>
						<span className="placeholder col-12" />
						<span className="placeholder col-10" />
						<span className="placeholder col-6" />
					</p>
				</blockquote>
				<figcaption className="blockquote-footer m-0">
					<span className="placeholder col-7" />
				</figcaption>
			</figure>
		</>
	);
};

export const CategoryListSkeleton = () => {
	return (
		<>
			<span className="visually-hidden">Loading...</span>
			<ul
				className="list-group list-group-flush placeholder-glow"
				aria-hidden="true"
			>
				{CATEGORY_WIDTHS.map((width) => (
					<li key={width} className="list-group-item">
						<div className="d-flex justify-content-between align-items-center gap-2 py-2">
							<span className={`placeholder ${width}`} />
							<span
								className="placeholder rounded-pill"
								style={{ width: "1.75rem" }}
							/>
						</div>
					</li>
				))}
			</ul>
		</>
	);
};

export const ForecastSkeleton = () => {
	return (
		<>
			<span className="visually-hidden">Loading...</span>
			<div className="placeholder-glow" aria-hidden="true">
				<span className="placeholder" style={{ width: "7.5rem" }} />
				<p className="display-1">
					<span className="placeholder" style={{ width: "2.2em" }} />
				</p>
				<span className="placeholder" style={{ width: "6.5rem" }} />
				<br />
				<span className="placeholder" style={{ width: "9.5rem" }} />
				<br />
				<span className="placeholder" style={{ width: "8rem" }} />
			</div>
		</>
	);
};
