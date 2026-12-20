import {
	BlogArticleSkeleton,
	HeaderSkeleton,
} from "@/components/blog/skeletons";
import { LoadingStatus, range } from "@/components/nfabusiness/skeletons";

const TITLE_WIDTHS = ["col-9", "col-6", "col-10", "col-7", "col-8", "col-5"];
const TEXT_WIDTHS = ["col-12", "col-10", "col-11", "col-7"];
const FORUM_WIDTHS = ["14rem", "22rem", "10rem", "18rem", "26rem", "12rem"];
const QUIZ_FACTS = ["9ch", "8ch", "11ch", "11ch", "13ch", "10ch"];

export const MAX_SKELETON_ITEMS = 12;

export const skeletonCountOf = (limit, fallback = 10) =>
	Math.min(Math.max(Number(limit) || fallback, 1), MAX_SKELETON_ITEMS);

const TextLines = ({ lines = 2, className = "card-text" }) => {
	return (
		<p className={className}>
			{range(lines).map((line) => (
				<span
					key={line}
					className={`placeholder ${TEXT_WIDTHS[line % TEXT_WIDTHS.length]}`}
				/>
			))}
		</p>
	);
};

/* Course and snippet cards: image, date, title, optional excerpt, button. */
export const PostCardSkeleton = ({
	index = 0,
	columnClass = "col",
	imageHeight = 207,
	textLines = 0,
	buttonWidth = "5.5rem",
}) => {
	return (
		<div
			className={columnClass}
			style={columnClass === "col" ? { minWidth: "15rem" } : undefined}
			aria-hidden="true"
		>
			<div className="card mb-4">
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
						<span
							className={`placeholder ${TITLE_WIDTHS[index % TITLE_WIDTHS.length]}`}
						/>
					</h2>
					{textLines > 0 && <TextLines lines={textLines} />}
					<span
						className="btn btn-sm btn-secondary disabled placeholder"
						style={{ width: buttonWidth }}
					/>
				</div>
			</div>
		</div>
	);
};

export const PostCardsSkeleton = ({ count = 10, label = "items", ...card }) => {
	return (
		<>
			<LoadingStatus text={`Loading ${label}...`} />
			{range(count).map((index) => (
				<PostCardSkeleton key={index} index={index} {...card} />
			))}
		</>
	);
};

export const QuizCardSkeleton = ({ index = 0 }) => {
	return (
		<div className="col-lg-6" aria-hidden="true">
			<div className="card mb-3 placeholder-glow">
				<span
					className="placeholder card-img-top rounded-0 d-block"
					style={{ height: "200px" }}
				/>
				<div className="card-body">
					<h5 className="card-title">
						<span
							className={`placeholder ${TITLE_WIDTHS[index % TITLE_WIDTHS.length]}`}
						/>
					</h5>
					<TextLines lines={2} />
				</div>
				<ul className="list-group list-group-flush">
					<li className="list-group-item p-0">
						<p className="m-0" />
					</li>
					{QUIZ_FACTS.map((width) => (
						<li key={width} className="list-group-item">
							<p className="m-0">
								<span className="placeholder" style={{ width }} />
							</p>
						</li>
					))}
				</ul>
				<div className="card-footer">
					<span className="float-end placeholder" style={{ width: "8ch" }} />
					<span className="invisible">&nbsp;</span>
				</div>
			</div>
		</div>
	);
};

export const QuizCardsSkeleton = ({ count = 10 }) => {
	return (
		<>
			<LoadingStatus text="Loading quizzes..." />
			{range(count).map((index) => (
				<QuizCardSkeleton key={index} index={index} />
			))}
		</>
	);
};

export const ForumRowsSkeleton = ({ count = 10 }) => {
	return (
		<>
			<LoadingStatus text="Loading topics..." />
			<ul className="list-group placeholder-glow" aria-hidden="true">
				{range(count).map((index) => (
					<li
						key={index}
						className="list-group-item"
						style={{ marginRight: "4px", marginLeft: "12px" }}
					>
						<div className="float-start">
							<span className="btn btn-link btn-sm disabled">
								<span
									className="placeholder"
									style={{ width: FORUM_WIDTHS[index % FORUM_WIDTHS.length] }}
								/>
							</span>
						</div>
						<div className="float-end">
							<span
								className="badge bg-secondary me-1 placeholder"
								style={{ width: "4.5rem" }}
							>
								&nbsp;
							</span>
							<span
								className="badge bg-secondary me-1 placeholder"
								style={{ width: "5.5rem" }}
							>
								&nbsp;
							</span>
						</div>
					</li>
				))}
			</ul>
		</>
	);
};

export const LinkRowsSkeleton = ({ count = 10, label = "links" }) => {
	return (
		<>
			<LoadingStatus text={`Loading ${label}...`} />
			<ul
				className="list-group list-group-flush placeholder-glow"
				aria-hidden="true"
			>
				{range(count).map((index) => (
					<li key={index} className="list-group-item">
						<span
							className="placeholder"
							style={{ width: FORUM_WIDTHS[index % FORUM_WIDTHS.length] }}
						/>
					</li>
				))}
			</ul>
		</>
	);
};

export const ChangelogSkeleton = ({ count = 10 }) => {
	return (
		<>
			<LoadingStatus text="Loading changelogs..." />
			{/* Mirrors components/changelog/list.js + single.js: one month header, day column rows. */}
			<div className="card overflow-hidden mb-4 placeholder-glow" aria-hidden="true">
				<h2
					className="mb-0 px-3 py-2 bg-body-tertiary border-bottom text-uppercase fw-semibold"
					style={{ fontSize: "0.75rem", letterSpacing: "0.08em" }}
				>
					<span className="placeholder" style={{ width: "12ch" }} />
				</h2>
				<ol className="list-group list-group-flush">
					{range(count).map((index) => (
						<li key={index} className="list-group-item py-3">
							<div className="d-flex align-items-start gap-3">
								<span
									className="flex-shrink-0 text-center"
									style={{ width: "2.5rem" }}
								>
									<span className="d-block fs-4 fw-semibold lh-1 font-monospace">
										<span className="placeholder" style={{ width: "2ch" }} />
									</span>
									<span className="d-block mt-1 small text-uppercase">
										<span className="placeholder" style={{ width: "3ch" }} />
									</span>
								</span>
								<div className="flex-grow-1" style={{ minWidth: 0 }}>
									<div className="d-flex flex-wrap align-items-center gap-2 mb-1 small">
										<span className="px-1 border rounded">
											<span className="placeholder" style={{ width: "5ch" }} />
										</span>
										<span className="placeholder" style={{ width: "9ch" }} />
									</div>
									<h3 className="h6 mb-2">
										<span
											className={`placeholder ${TITLE_WIDTHS[index % TITLE_WIDTHS.length]}`}
											style={{ maxWidth: "24rem" }}
										/>
									</h3>
									<ul className="list-inline mb-2">
										<li className="list-inline-item">
											<span className="badge rounded-pill border">
												<span className="placeholder" style={{ width: "5.5rem" }} />
											</span>
										</li>
									</ul>
									<p className="mb-1 small">
										<span className="placeholder col-10" />
									</p>
									<div className="small">
										<span className="placeholder" style={{ width: "14ch" }} />
									</div>
								</div>
							</div>
						</li>
					))}
				</ol>
			</div>
		</>
	);
};

export const ProfileCardsSkeleton = ({ count = 12 }) => {
	return (
		<>
			<LoadingStatus text="Loading profiles..." />
			{range(count).map((index) => (
				<div key={index} className="col-lg-3 mb-3" aria-hidden="true">
					<div className="border border-1 placeholder-glow">
						<span className="widget-header placeholder d-block w-100" />
						<div className="widget-body text-center">
							<span
								className="widget-img img-circle img-border placeholder d-inline-block"
								style={{ verticalAlign: "middle" }}
							/>
							<h4 className="m-0">
								<span className="placeholder col-6" />
							</h4>
							<p className="m-0">
								<span className="placeholder col-4" />
							</p>
							<div className="py-1" />
						</div>
					</div>
				</div>
			))}
		</>
	);
};

export const FeedPostSkeleton = ({ index = 0 }) => {
	return (
		<article className="mb-3" aria-hidden="true">
			<div className="card placeholder-glow">
				<div className="card-header d-flex justify-content-between align-items-center">
					<span
						className="placeholder rounded-5"
						style={{ width: 35, height: 35 }}
					/>
					<span className="placeholder" style={{ width: "12ch" }} />
					<span className="placeholder" style={{ width: "1.5em" }} />
				</div>
				<div className="card-body">
					<TextLines lines={2 + (index % 2)} className="mb-0" />
				</div>
				<div className="card-footer d-flex gap-3">
					<span className="placeholder" style={{ width: "5ch" }} />
					<span className="placeholder" style={{ width: "8ch" }} />
					<span className="placeholder ms-auto" style={{ width: "9ch" }} />
				</div>
			</div>
		</article>
	);
};

export const FeedSkeleton = ({ count = 5, heading = "Timeline" }) => {
	return (
		<>
			<LoadingStatus text="Loading posts..." />
			<h2>{heading}</h2>
			{range(count).map((index) => (
				<FeedPostSkeleton key={index} index={index} />
			))}
		</>
	);
};

export const SidebarCardSkeleton = ({ title, rows = 5 }) => {
	return (
		<div className="card mb-4">
			<div className="card-header">{title}</div>
			<div className="card-body p-0 placeholder-glow" aria-hidden="true">
				<ul className="list-group list-group-flush">
					{range(rows).map((index) => (
						<li key={index} className="list-group-item">
							<span className="btn btn-sm btn-link disabled">
								<span
									className="placeholder"
									style={{ width: `${8 + ((index * 5) % 9)}ch` }}
								/>
							</span>
						</li>
					))}
				</ul>
			</div>
		</div>
	);
};

export const SearchCardSkeleton = () => {
	return (
		<div className="card mb-4" aria-hidden="true">
			<div className="card-header">Search</div>
			<div className="card-body">
				<div className="input-group">
					<input
						className="form-control"
						placeholder="Enter search term..."
						disabled
						tabIndex={-1}
					/>
					<span className="btn btn-secondary disabled">Go!</span>
				</div>
			</div>
		</div>
	);
};

const SidebarColumn = ({ children }) => {
	return (
		<div className="col-xl-4 col-lg-4 col-md-4 col-sm-12 col-xs-12 d-none d-sm-none d-md-none d-lg-block dm-xl-block">
			{children}
		</div>
	);
};

/* Index pages: header, main column and the section's sidebar. */
export const PublicListPageSkeleton = ({
	variant = "cards",
	count = 10,
	sidebar = true,
	categories = false,
	label = "items",
}) => {
	const items = {
		cards: (
			<>
				<PostCardSkeleton />
				<div className="row">
					<PostCardsSkeleton count={count} label={label} />
				</div>
			</>
		),
		snippets: (
			<>
				<PostCardSkeleton textLines={2} />
				<div className="row">
					<PostCardsSkeleton count={count} label={label} textLines={2} />
				</div>
			</>
		),
		quizzes: (
			<div className="row">
				<QuizCardsSkeleton count={count} />
			</div>
		),
		forums: (
			<div className="row">
				<ForumRowsSkeleton count={count} />
			</div>
		),
	};

	return (
		<>
			<HeaderSkeleton />
			<section className="py-5">
				<div className="container">
					<div className="row">
						<div className="col-lg-8">{items[variant] ?? items.cards}</div>
						{sidebar === true ? (
							<SidebarColumn>
								<SearchCardSkeleton />
								{categories && <SidebarCardSkeleton title="Categories" />}
							</SidebarColumn>
						) : (
							sidebar
						)}
					</div>
				</div>
			</section>
		</>
	);
};

export const ProfilesPageSkeleton = ({ count = 12 }) => {
	return (
		<>
			<HeaderSkeleton />
			<section className="py-5">
				<div className="container">
					<div className="row">
						<div className="col-lg-12">
							<div className="row">
								<ProfileCardsSkeleton count={count} />
							</div>
						</div>
					</div>
				</div>
			</section>
		</>
	);
};

export const ChangelogPageSkeleton = ({ count = 10 }) => {
	return (
		<>
			<HeaderSkeleton />
			<section className="py-5">
				<div className="container">
					<ChangelogSkeleton count={count} />
				</div>
			</section>
		</>
	);
};

const FormFieldsSkeleton = ({ fields = 3 }) => {
	return range(fields).map((index) => (
		<div key={index}>
			<div className="form-label">
				<span
					className="placeholder"
					style={{ width: `${5 + ((index * 3) % 7)}ch` }}
				/>
			</div>
			<div
				className="form-control mb-3 bg-body-tertiary"
				style={{ height: "calc(1.5em + 0.75rem + 2px)" }}
			/>
		</div>
	));
};

/* QR code generator and short URL pages: form sidebar + list card. */
export const ToolListPageSkeleton = ({ count = 10, label = "links" }) => {
	return (
		<>
			<HeaderSkeleton />
			<section className="py-5">
				<div className="container-fluid">
					<div className="row">
						<SidebarColumn>
							<div className="placeholder-glow" aria-hidden="true">
								<FormFieldsSkeleton fields={3} />
								<span
									className="btn btn-secondary disabled placeholder"
									style={{ width: "6rem" }}
								/>
							</div>
						</SidebarColumn>
						<div className="col-lg-8">
							<div className="card rounded-0 mb-3">
								<div className="card-header">
									<div className="d-flex align-items-center">
										<span className="btn btn-link btn-sm disabled">
											Find your URLs:
										</span>
									</div>
								</div>
								<LinkRowsSkeleton count={count} label={label} />
							</div>
						</div>
					</div>
				</div>
			</section>
		</>
	);
};

/* Read pages: header + article column + sidebar. */
export const PublicReadPageSkeleton = ({
	sidebar = true,
	image = true,
	column,
}) => {
	return (
		<>
			<HeaderSkeleton lines={2} description={false} />
			<section className="py-5">
				<div className="container">
					<div className="row">
						<div className={column ?? (sidebar ? "col-lg-8" : "col-lg-12")}>
							<BlogArticleSkeleton image={image} />
						</div>
						{sidebar === true ? (
							<SidebarColumn>
								<SearchCardSkeleton />
								<SidebarCardSkeleton title="Related" rows={4} />
							</SidebarColumn>
						) : (
							sidebar || null
						)}
					</div>
				</div>
			</section>
		</>
	);
};

const FormCardSkeleton = ({ title, fields = 4, footer = false }) => {
	return (
		<div className="card">
			<div className="card-header placeholder-glow">
				{title ?? <span className="placeholder col-3" />}
			</div>
			<div className="card-body placeholder-glow" aria-hidden="true">
				<FormFieldsSkeleton fields={fields} />
				<span
					className="btn btn-secondary disabled placeholder"
					style={{ width: "6rem" }}
				/>
			</div>
			{footer && (
				<div className="card-footer placeholder-glow" aria-hidden="true">
					<span className="placeholder col-4" />
				</div>
			)}
		</div>
	);
};

/* Account pages: the real account menu (static) + the page's form card. */
export const AccountFormPageSkeleton = ({ sidebar = null, title, fields }) => {
	return (
		<div className="container my-4">
			<div className="row">
				{sidebar}
				<div className="col-lg-8">
					<LoadingStatus text="Loading your account..." />
					<FormCardSkeleton title={title} fields={fields} />
				</div>
			</div>
		</div>
	);
};

/* Login, register and token pages: one centered card. */
export const CenteredFormPageSkeleton = ({ title, fields = 2 }) => {
	return (
		<div className="container align-content-center" style={{ height: "100vh" }}>
			<div className="row">
				<div className="col-lg-12">
					<LoadingStatus text="Loading..." />
					<FormCardSkeleton title={title} fields={fields} footer />
				</div>
			</div>
		</div>
	);
};

const JumbotronSkeleton = ({ children, aside }) => {
	return (
		<header className="bg-secondary py-5" aria-hidden="true">
			<div className="container">
				<div className="row my-5 placeholder-glow">
					<div className="col-lg-8">
						<div className="text-white">{children}</div>
					</div>
					{aside && <div className="col-lg-4">{aside}</div>}
				</div>
			</div>
		</header>
	);
};

export const CourseReadPageSkeleton = ({ rows = 6 }) => {
	return (
		<>
			<LoadingStatus text="Loading course..." />
			<JumbotronSkeleton
				aside={
					<figure className="mb-4 bg-dark">
						<span
							className="placeholder d-block w-100"
							style={{ aspectRatio: "2 / 1" }}
						/>
					</figure>
				}
			>
				<h1 className="fw-bolder">
					<span className="placeholder col-9" />
				</h1>
				<p className="lead">
					<span className="placeholder col-11" />
					<span className="placeholder col-6" />
				</p>
				<p>
					<span className="badge bg-dark placeholder me-1" style={{ width: "5rem" }}>
						&nbsp;
					</span>
					<span className="badge bg-dark placeholder" style={{ width: "6rem" }}>
						&nbsp;
					</span>
				</p>
				<p className="fs-4 fw-bolder">
					<span className="placeholder" style={{ width: "5ch" }} />
				</p>
			</JumbotronSkeleton>
			<section className="py-5">
				<div className="container">
					<div className="row">
						<div className="col-lg-8 placeholder-glow" aria-hidden="true">
							<div className="card mb-3">
								<div className="card-header">
									<span className="placeholder col-3" />
								</div>
								<div className="card-body">
									<TextLines lines={3} />
								</div>
							</div>
							<div className="card">
								<div className="card-header">
									<span className="placeholder col-4" />
								</div>
								<ul className="list-group list-group-flush">
									{range(rows).map((index) => (
										<li key={index} className="list-group-item">
											<span
												className="placeholder"
												style={{ width: FORUM_WIDTHS[index % FORUM_WIDTHS.length] }}
											/>
										</li>
									))}
								</ul>
							</div>
						</div>
					</div>
				</div>
			</section>
		</>
	);
};

export const CourseVideoPageSkeleton = ({ rows = 8 }) => {
	return (
		<>
			<LoadingStatus text="Loading lesson..." />
			<div
				className="bg-secondary border-0 rounded-0 p-0 placeholder-glow"
				aria-hidden="true"
			>
				<div className="container-fluid">
					<div className="row">
						<div className="col-lg-9 p-0">
							<span
								className="placeholder d-block w-100"
								style={{ aspectRatio: "16 / 9" }}
							/>
						</div>
						<div className="col-lg-3 p-0">
							<ul className="list-group list-group-flush rounded-0">
								{range(rows).map((index) => (
									<li key={index} className="list-group-item">
										<span
											className={`placeholder ${TITLE_WIDTHS[index % TITLE_WIDTHS.length]}`}
										/>
									</li>
								))}
							</ul>
						</div>
					</div>
				</div>
			</div>
			<div className="container placeholder-glow" aria-hidden="true">
				<div className="row">
					<div className="col-lg-8">
						<div className="card mb-3">
							<div className="card-body">
								<TextLines lines={4} />
							</div>
						</div>
					</div>
				</div>
			</div>
		</>
	);
};

export const ProfileReadPageSkeleton = () => {
	return (
		<>
			<LoadingStatus text="Loading profile..." />
			<header className="bg-secondary" aria-hidden="true">
				<div className="container">
					<div className="row my-5 placeholder-glow">
						<div className="col">
							<figure className="mb-4">
								<span
									className="placeholder img-thumbnail d-block"
									style={{ width: 150, height: 150 }}
								/>
							</figure>
						</div>
						<div className="col-lg-8 text-white">
							<h1 className="fw-bolder">
								<span className="placeholder col-5" />
							</h1>
							<p className="lead">
								<span className="placeholder col-8" />
							</p>
						</div>
					</div>
				</div>
			</header>
			<div className="profile-navbar bg-dark mb-4" aria-hidden="true">
				<div className="container">
					<div className="row">
						<div className="col-lg-12 placeholder-glow py-2">
							{range(4).map((index) => (
								<span
									key={index}
									className="placeholder bg-light me-3"
									style={{ width: "6ch" }}
								/>
							))}
						</div>
					</div>
				</div>
			</div>
			<section className="py-5">
				<div className="container">
					<div className="row">
						<SidebarColumn>
							<SidebarCardSkeleton title="About" rows={4} />
						</SidebarColumn>
						<div className="col-lg-8">
							<FeedSkeleton count={3} />
						</div>
					</div>
				</div>
			</section>
		</>
	);
};
