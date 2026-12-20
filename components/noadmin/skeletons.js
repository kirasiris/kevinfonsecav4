import AdminStatusesMenu from "@/components/global/globalstatusesmenu";
import {
	CompactRowSkeleton,
	EditorSkeleton,
	FieldSkeleton,
	FormButtonsSkeleton,
	FormSkeleton as BaseFormSkeleton,
	Line,
	ListHeaderSkeleton,
	ListSkeleton as BaseListSkeleton,
	LoadingStatus,
	PaginationSkeleton,
	ReadSkeleton as BaseReadSkeleton,
	TextCardSkeleton,
	range,
	rowCountOf,
} from "@/components/nfabusiness/skeletons";

const ALL_STATUSES = ["published", "draft", "scheduled", "trashed"];
const NO_SCHEDULED = ["published", "draft", "trashed"];
const TRASH_AND_DELETE = ["trash", "delete"];
const DELETE_ONLY = ["delete"];

// Mirrors what each section's index page passes to AdminStatusesMenu and List.
export const NOADMIN_SECTIONS = {
	animes: {
		pageText: "Animes",
		statuses: ALL_STATUSES,
		categoryType: "anime",
		bulk: TRASH_AND_DELETE,
		thumbnail: true,
		form: "sidebar",
	},
	backlogs: {
		pageText: "Backlogs",
		statuses: NO_SCHEDULED,
		bulk: TRASH_AND_DELETE,
		form: "sidebar",
		read: "card",
	},
	blogs: {
		pageText: "Blogs",
		statuses: ALL_STATUSES,
		categoryType: "blog",
		bulk: TRASH_AND_DELETE,
		thumbnail: true,
		form: "sidebar",
	},
	categories: {
		pageText: "Categories",
		statuses: ALL_STATUSES,
		bulk: [],
		badges: 5,
		formColumn: true,
	},
	cdalbums: {
		pageText: "CD Albums",
		statuses: ALL_STATUSES,
		categoryType: "album",
		bulk: TRASH_AND_DELETE,
		thumbnail: true,
		form: "sidebar",
		read: "card",
	},
	changelogs: {
		pageText: "Changelogs",
		statuses: NO_SCHEDULED,
		bulk: TRASH_AND_DELETE,
		row: "changelog",
		form: "editor",
	},
	comments: {
		pageText: "Comments",
		statuses: ALL_STATUSES,
		addNew: false,
		bulk: TRASH_AND_DELETE,
		form: "editor",
	},
	contactemails: {
		pageText: "Contact Emails",
		statuses: [],
		addNew: false,
		bulk: TRASH_AND_DELETE,
		badges: 1,
		read: "email",
	},
	forums: {
		pageText: "Forums",
		statuses: ALL_STATUSES,
		bulk: TRASH_AND_DELETE,
		form: "sidebar",
	},
	logs: {
		pageText: "Logs",
		statuses: [],
		addNew: false,
		bulk: DELETE_ONLY,
		badges: 4,
	},
	menus: {
		pageText: "Menus",
		statuses: ALL_STATUSES,
		bulk: TRASH_AND_DELETE,
		form: "sidebar",
		read: "card",
	},
	movies: {
		pageText: "Movies",
		statuses: ALL_STATUSES,
		categoryType: "movie",
		bulk: TRASH_AND_DELETE,
		thumbnail: true,
		form: "sidebar",
		read: "card",
	},
	newsletteremails: {
		pageText: "Newsletter Emails",
		statuses: NO_SCHEDULED,
		bulk: TRASH_AND_DELETE,
		form: "sidebar",
		read: "email",
	},
	newslettersubscribers: {
		pageText: "Newsletter Subscribers",
		statuses: [],
		addNew: false,
		bulk: DELETE_ONLY,
		form: "plain",
	},
	polls: {
		pageText: "Polls",
		statuses: ALL_STATUSES,
		bulk: TRASH_AND_DELETE,
		thumbnail: true,
		form: "sidebar",
		read: "card",
	},
	presentations: {
		pageText: "Presentations",
		statuses: [],
		bulk: DELETE_ONLY,
		thumbnail: true,
	},
	qrcodes: {
		pageText: "QR Codes",
		statuses: ALL_STATUSES,
		addNew: false,
		bulk: TRASH_AND_DELETE,
		formColumn: true,
	},
	quizzes: {
		pageText: "Quizzes",
		statuses: ALL_STATUSES,
		categoryType: "quiz",
		bulk: TRASH_AND_DELETE,
		thumbnail: true,
		form: "sidebar",
		read: "card",
	},
	quotes: {
		pageText: "Quotes",
		statuses: NO_SCHEDULED,
		bulk: TRASH_AND_DELETE,
		formColumn: true,
	},
	reports: {
		pageText: "Reports",
		statuses: [],
		addNew: false,
		bulk: DELETE_ONLY,
		form: "editor",
	},
	secrets: {
		pageText: "Secrets",
		statuses: NO_SCHEDULED,
		bulk: TRASH_AND_DELETE,
		row: "secret",
		form: "editor",
	},
	settings: {
		pageText: "Settings",
		statuses: [],
		bulk: DELETE_ONLY,
		badges: 1,
		form: "editor",
	},
	shorturls: {
		pageText: "Short Urls",
		statuses: ALL_STATUSES,
		bulk: TRASH_AND_DELETE,
		formColumn: true,
	},
	snippets: {
		pageText: "Snippets",
		statuses: ALL_STATUSES,
		bulk: TRASH_AND_DELETE,
		thumbnail: true,
		form: "editor",
	},
	themes: {
		pageText: "Themes",
		statuses: ALL_STATUSES,
		categoryType: "theme",
		bulk: TRASH_AND_DELETE,
		thumbnail: true,
		form: "sidebar",
	},
	users: {
		pageText: "Users",
		statuses: [],
		bulk: DELETE_ONLY,
		row: "user",
		form: "editor",
		read: "card",
	},
};

const CHIP_WIDTHS = ["4rem", "5.5rem", "3.5rem"];
const STRIPE_LABELS = ["Stripe customer", "Stripe seller"];

const menuPropsOf = (section) => {
	const config = NOADMIN_SECTIONS[section] ?? {};
	const links = Object.fromEntries(
		(config.statuses ?? []).map((status) => [
			`${status}Link`,
			`/noadmin/${section}/${status}`,
		]),
	);
	if (section === "categories") links.categoriesLink = "/noadmin/categories";
	if (config.categoryType) {
		links.categoriesLink = `/noadmin/${section}/categories`;
		links.categoryType = config.categoryType;
	}
	return { allLink: `/noadmin/${section}`, ...links };
};

const Chip = ({ index = 0 }) => {
	return (
		<span className="badge rounded-pill border text-body-secondary">
			<span
				className="placeholder"
				style={{ width: CHIP_WIDTHS[index % CHIP_WIDTHS.length] }}
			/>
		</span>
	);
};

// Mirrors components/noadmin/changelogs/single.js: day column, meta line, title, excerpt.
const ChangelogRowSkeleton = ({ index = 0 }) => {
	return (
		<li className="list-group-item py-3">
			<div className="d-flex align-items-start gap-3">
				<span className="flex-shrink-0 text-center" style={{ width: "2.5rem" }}>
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
						<Line width={index % 2 ? "col-6" : "col-8"} />
					</h3>
					<ul className="list-inline mb-2">
						<li className="list-inline-item">
							<Chip index={index} />
						</li>
					</ul>
					<p className="mb-1 small">
						<Line width={index % 2 ? "col-9" : "col-11"} />
						<span className="d-lg-none">
							<br />
							<Line width="col-7" />
						</span>
					</p>
					<div className="small">
						<span className="placeholder" style={{ width: "14ch" }} />
					</div>
				</div>
				<div className="flex-shrink-0">
					<span className="dropdown-toggle btn btn-secondary disabled">
						Options
					</span>
				</div>
			</div>
		</li>
	);
};

const ChangelogListSkeleton = ({ header, rows = 10 }) => {
	return (
		<>
			<LoadingStatus text="Loading Changelogs..." />
			<ListHeaderSkeleton {...header} />
			<div className="placeholder-glow" aria-hidden="true">
				<div>
					<h2
						className="mb-0 px-3 py-2 bg-body-tertiary border-bottom text-uppercase fw-semibold"
						style={{ fontSize: "0.75rem", letterSpacing: "0.08em" }}
					>
						<span className="placeholder" style={{ width: "12ch" }} />
					</h2>
					<ol className="list-group list-group-flush">
						{range(rowCountOf(rows)).map((index) => (
							<ChangelogRowSkeleton key={index} index={index} />
						))}
					</ol>
				</div>
				<p className="mb-0 px-3 py-2 border-top">
					<span className="placeholder" style={{ width: "4ch" }} />
				</p>
			</div>
			<PaginationSkeleton limit={Number(rows) || 10} />
		</>
	);
};

// Mirrors components/noadmin/secrets/single.js: glyph avatar, nickname + meta,
// three-line excerpt, chips. Infinite list, so a footer instead of pagination.
const SecretRowSkeleton = ({ index = 0 }) => {
	return (
		<li className="list-group-item py-3">
			<div className="d-flex align-items-start gap-3">
				<span
					className="flex-shrink-0 rounded-circle placeholder"
					style={{ width: 44, height: 44 }}
				/>
				<div className="flex-grow-1" style={{ minWidth: 0 }}>
					<div className="d-flex flex-wrap align-items-baseline column-gap-2 row-gap-1">
						<h3 className="h6 mb-0">
							<span
								className="placeholder"
								style={{ width: index % 2 ? "7ch" : "10ch" }}
							/>
						</h3>
						<span className="small">
							<span className="placeholder" style={{ width: "20ch" }} />
						</span>
					</div>
					<p className="mb-0 mt-2">
						<Line width={index % 3 ? "col-11" : "col-6"} />
						{index % 3 !== 0 && (
							<>
								<br />
								<Line width={index % 2 ? "col-8" : "col-5"} />
							</>
						)}
					</p>
					<div className="d-flex flex-wrap gap-2 mt-2 small">
						{index % 2 === 0 && <Chip index={index} />}
					</div>
				</div>
				<div className="flex-shrink-0">
					<span className="dropdown-toggle btn btn-secondary disabled">
						Options
					</span>
				</div>
			</div>
		</li>
	);
};

const SecretListSkeleton = ({ header, rows = 10 }) => {
	return (
		<>
			<LoadingStatus text="Loading Secrets..." />
			<ListHeaderSkeleton {...header} />
			<div className="placeholder-glow" aria-hidden="true">
				<ul className="list-group list-group-flush">
					{range(rowCountOf(rows)).map((index) => (
						<SecretRowSkeleton key={index} index={index} />
					))}
				</ul>
				<div className="d-flex justify-content-between gap-2 px-3 py-2 border-top small">
					<span className="placeholder" style={{ width: "16ch" }} />
					<span className="placeholder" style={{ width: "9ch" }} />
				</div>
			</div>
		</>
	);
};

// Mirrors components/noadmin/users/single.js: avatar, identity, roles, Stripe IDs.
const UserRowSkeleton = ({ index = 0 }) => {
	return (
		<li className="list-group-item py-3">
			<div className="d-flex align-items-start gap-3">
				<span
					className="flex-shrink-0 rounded-circle placeholder"
					style={{ width: 44, height: 44 }}
				/>
				<div className="flex-grow-1" style={{ minWidth: 0 }}>
					<div className="row g-2 align-items-center">
						<div className="col-12 col-lg-5">
							<h2 className="h6 mb-0">
								<Line width={index % 2 ? "col-5" : "col-7"} />
							</h2>
							<p className="mb-0 small">
								<Line width="col-8" />
							</p>
							<p className="mb-0 small">
								<Line width="col-5" />
							</p>
						</div>
						<div className="col-12 col-md-5 col-lg-3">
							<Chip index={index} />
						</div>
						<div className="col-12 col-md-7 col-lg-4">
							<dl className="d-flex flex-column row-gap-1 mb-0 small">
								{STRIPE_LABELS.map((label) => (
									<div
										key={label}
										className="d-flex flex-column flex-sm-row column-gap-3"
									>
										<dt
											className="flex-shrink-0 fw-normal text-body-secondary"
											style={{ width: "7.5rem" }}
										>
											{label}
										</dt>
										<dd className="mb-0 flex-grow-1">
											<Line width="col-8" />
										</dd>
									</div>
								))}
							</dl>
						</div>
					</div>
				</div>
				<div className="flex-shrink-0">
					<span className="dropdown-toggle btn btn-secondary disabled">
						Options
					</span>
				</div>
			</div>
		</li>
	);
};

const ROWS = { user: UserRowSkeleton };

export const ListSkeleton = ({
	section = "",
	rows = 10,
	countDocs = false,
}) => {
	const config = NOADMIN_SECTIONS[section] ?? {};
	const header = {
		pageText: config.pageText ?? "",
		addNew: config.addNew ?? true,
		bulk: config.bulk ?? [],
		countDocs,
	};

	if (config.row === "changelog")
		return <ChangelogListSkeleton header={header} rows={rows} />;
	if (config.row === "secret")
		return <SecretListSkeleton header={header} rows={rows} />;

	return (
		<BaseListSkeleton
			{...header}
			rows={rows}
			thumbnail={config.thumbnail ?? false}
			badges={config.badges ?? 2}
			row={ROWS[config.row]}
		/>
	);
};

// Category pages (`/noadmin/<type>/categories`) share the section menu but list
// that type's categories next to the create form, with bulk + "Count docs".
const CATEGORY_TITLES = {
	animes: "Anime Categories",
	blogs: "Blog Categories",
	cdalbums: "CD Albums Genres",
	movies: "Movie Categories",
	quizzes: "Quizzes Categories",
	themes: "Theme Categories",
};

const CategoriesListSkeleton = ({ section, rows }) => {
	return (
		<BaseListSkeleton
			pageText={CATEGORY_TITLES[section] ?? "Categories"}
			bulk={section === "categories" ? [] : TRASH_AND_DELETE}
			countDocs
			rows={rows}
			badges={5}
			thumbnail={false}
		/>
	);
};

const FormColumnSkeleton = () => {
	return (
		<div className="placeholder-glow" aria-hidden="true">
			{range(3).map((index) => (
				<FieldSkeleton key={index} index={index} />
			))}
			<FormButtonsSkeleton />
		</div>
	);
};

export const ListPageSkeleton = ({
	section = "",
	rows = 10,
	categories = false,
}) => {
	const config = NOADMIN_SECTIONS[section] ?? {};
	const card = (
		<div className="card rounded-0">
			{categories ? (
				<CategoriesListSkeleton section={section} rows={rows} />
			) : (
				<ListSkeleton
					section={section}
					rows={rows}
					countDocs={section === "categories"}
				/>
			)}
		</div>
	);

	return (
		<div className="container-fluid px-0">
			<AdminStatusesMenu {...menuPropsOf(section)} />
			{categories || config.formColumn ? (
				<div className="row">
					<div className="col">
						<FormColumnSkeleton />
					</div>
					<div className="col-lg-10">{card}</div>
				</div>
			) : (
				card
			)}
		</div>
	);
};

const EditorFormSkeleton = () => {
	return (
		<div className="container-fluid px-0">
			<LoadingStatus text="Loading form..." />
			<div className="placeholder-glow" aria-hidden="true">
				<FieldSkeleton index={0} />
				<EditorSkeleton />
				<div className="row">
					{range(2).map((index) => (
						<div key={index} className="col">
							<FieldSkeleton index={index + 1} />
						</div>
					))}
				</div>
				<FieldSkeleton index={3} />
				<FormButtonsSkeleton />
			</div>
		</div>
	);
};

export const FormSkeleton = ({ variant = "sidebar" }) => {
	if (variant === "editor") return <EditorFormSkeleton />;
	return <BaseFormSkeleton variant={variant} />;
};

// Records with a child list (menus pages, poll/quiz questions, media managers).
const CardReadSkeleton = ({ rows = 10 }) => {
	return (
		<div className="container-fluid px-0">
			<LoadingStatus />
			<div className="placeholder-glow" aria-hidden="true">
				<TextCardSkeleton />
				<div className="card rounded-0">
					<ul className="list-group list-group-flush">
						{range(rowCountOf(rows)).map((index) => (
							<CompactRowSkeleton key={index} index={index} />
						))}
					</ul>
				</div>
			</div>
		</div>
	);
};

export const ReadSkeleton = ({ variant = "article", rows = 10 }) => {
	if (variant === "card") return <CardReadSkeleton rows={rows} />;
	return <BaseReadSkeleton variant={variant} />;
};
