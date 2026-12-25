import NFAStatusesMenu from "@/components/global/globalstatusesmenu";

export const range = (count) =>
	Array.from({ length: count }, (_, index) => index);

const TITLE_WIDTHS = ["col-7", "col-5", "col-8", "col-6", "col-9", "col-4"];
const TEXT_WIDTHS = ["col-12", "col-11", "col-12", "col-10", "col-12", "col-7"];
const LABEL_WIDTHS = ["4ch", "7ch", "5ch", "9ch", "6ch", "8ch"];

const INPUT_HEIGHT = "calc(1.5em + 0.75rem + 2px)";
const MAX_ROWS = 25;

const POST_STATUSES = ["published", "draft", "scheduled", "trashed"];
const TRASH_AND_DELETE = ["trash", "delete"];

export const NFA_SECTIONS = {
	acquisitionsdisposals: {
		pageText: "Acquisitions and Disposals",
		statuses: ["pending", "fbiDenied", "acquired", "disposed"],
		bulk: [],
	},
	companies: {
		pageText: "Companies",
		statuses: POST_STATUSES,
		bulk: TRASH_AND_DELETE,
	},
	courses: {
		pageText: "Courses",
		statuses: POST_STATUSES,
		bulk: TRASH_AND_DELETE,
	},
	memberships: {
		pageText: "Memberships",
		statuses: ["activated", "disactivated"],
		bulk: ["delete"],
	},
	discounts: {
		pageText: "Discounts",
		statuses: ["published", "draft", "trashed"],
		bulk: TRASH_AND_DELETE,
		// A code row carries badges rather than a picture
		thumbnail: false,
		badges: 4,
	},
	apitokens: {
		pageText: "API tokens",
		statuses: ["activated", "disactivated"],
		bulk: TRASH_AND_DELETE,
		addNew: false,
		// A secret is a row of badges: nobody has a picture of a token
		thumbnail: false,
		badges: 5,
	},
	cards: {
		pageText: "Cards on file",
		statuses: [],
		bulk: [],
		addNew: false,
		// A card holder row carries badges rather than a picture
		thumbnail: false,
		badges: 3,
	},
	invoices: {
		pageText: "Invoices",
		statuses: ["paid", "partiallyRefunded", "refunded", "void"],
		bulk: [],
		addNew: false,
		// An invoice row carries badges where other sections carry a picture
		thumbnail: false,
		badges: 4,
	},
	orders: {
		pageText: "Orders",
		statuses: [
			"paid",
			"shipped",
			"delivered",
			"cancelled",
			"refundRequested",
			"partiallyRefunded",
			"refunded",
			"refundFailed",
		],
		bulk: [],
		addNew: false,
		// An order row carries badges where other sections carry a picture
		thumbnail: false,
		badges: 4,
	},
	products: {
		pageText: "Products",
		statuses: POST_STATUSES,
		bulk: TRASH_AND_DELETE,
	},
	sales: {
		pageText: "Sales",
		// The same orders grouped by seller, so the order tabs do not apply:
		// narrowing here is by seller, from a row's own menu
		statuses: [],
		bulk: [],
		addNew: false,
		thumbnail: false,
		badges: 5,
		// The list is topped by what it all came to, so the skeleton is too
		totals: 4,
	},
	realestates: {
		pageText: "Real Estates",
		statuses: POST_STATUSES,
		bulk: TRASH_AND_DELETE,
	},
	reviews: {
		pageText: "Reviews",
		statuses: POST_STATUSES,
		bulk: TRASH_AND_DELETE,
	},
	serviceemails: {
		pageText: "Service Emails",
		statuses: [],
		bulk: TRASH_AND_DELETE,
		addNew: false,
	},
	weapons: {
		pageText: "Weapons",
		statuses: ["published", "draft"],
		bulk: TRASH_AND_DELETE,
	},
};

export const rowCountOf = (limit) =>
	Math.min(Math.max(Number(limit) || 10, 1), MAX_ROWS);

const menuLinksOf = (section) =>
	Object.fromEntries(
		(NFA_SECTIONS[section]?.statuses ?? []).map((status) => [
			`${status}Link`,
			`/nfabusiness/${section}/${status.toLowerCase()}`,
		]),
	);

export const LoadingStatus = ({ text = "Loading..." }) => {
	return (
		<span className="visually-hidden" role="status">
			{text}
		</span>
	);
};

export const Line = ({ width = "col-12", className = "" }) => {
	return <span className={`placeholder ${width} ${className}`.trim()} />;
};

export const FieldSkeleton = ({ index = 0, height = INPUT_HEIGHT }) => {
	return (
		<>
			<div className="form-label">
				<span
					className="placeholder"
					style={{ width: LABEL_WIDTHS[index % LABEL_WIDTHS.length] }}
				/>
			</div>
			<div className="form-control mb-3 bg-body-tertiary" style={{ height }} />
		</>
	);
};

export const EditorSkeleton = ({ height = 240 }) => {
	return (
		<>
			<div className="form-label">
				<span className="placeholder" style={{ width: "4ch" }} />
			</div>
			<div className="border rounded mb-3 overflow-hidden">
				<div className="d-flex flex-wrap gap-1 border-bottom p-2">
					{range(9).map((index) => (
						<span
							key={index}
							className="placeholder rounded"
							style={{ width: 28, height: 28 }}
						/>
					))}
				</div>
				<div className="p-4" style={{ height: height - 46 }}>
					<Line width="col-9" />
				</div>
			</div>
		</>
	);
};

// The money a list is topped by: one figure per cell, over a label
export const TotalsSkeleton = ({ cells = 4 }) => {
	return (
		<div
			className="card-body border-bottom py-3 placeholder-glow"
			aria-hidden="true"
		>
			<div className="row g-3">
				{range(cells).map((index) => (
					<div key={index} className="col-6 col-lg-3">
						<p className="small mb-1">
							<span
								className="placeholder"
								style={{ width: LABEL_WIDTHS[index % LABEL_WIDTHS.length] }}
							/>
						</p>
						<p className="fs-4 mb-0">
							<span className="placeholder col-7" />
						</p>
					</div>
				))}
			</div>
		</div>
	);
};

export const ListHeaderSkeleton = ({
	pageText = "",
	addNew = true,
	bulk = [],
	countDocs = false,
}) => {
	return (
		<div className="card-header placeholder-glow" aria-hidden="true">
			<div className="float-start">
				<div className="d-flex align-items-center">
					<span className="btn btn-link btn-sm pe-none">
						{pageText} - (
						<span className="placeholder" style={{ width: "4ch" }} />)
					</span>
					<div className="d-none d-md-block">
						<input
							type="text"
							className="form-control"
							placeholder="Search title of object (EXACT MATCH)"
							disabled
							tabIndex={-1}
						/>
					</div>
				</div>
			</div>
			<div className="float-end my-1">
				<div className="btn-group">
					{addNew && (
						<span className="btn btn-primary btn-sm disabled">Add new</span>
					)}
					{countDocs && (
						<span className="btn btn-secondary btn-sm disabled">
							Count&nbsp;docs
						</span>
					)}
					{bulk.includes("trash") && (
						<span className="btn btn-dark btn-sm disabled">Trash all</span>
					)}
					{bulk.includes("delete") && (
						<span className="btn btn-danger btn-sm disabled">
							Delete all permanently
						</span>
					)}
				</div>
			</div>
		</div>
	);
};

const BADGE_WIDTHS = ["5.5rem", "4rem", "4.5rem", "6rem", "3.5rem"];

export const ListRowSkeleton = ({
	index = 0,
	thumbnail = true,
	badges = 2,
}) => {
	return (
		<li className="list-group-item">
			<div className="blog-item__panel">
				<div className="blog-item__detail">
					<div className="blog-item__info"></div>
					<h1 className="blog-item__title">
						<span className="blog-item__title-link">
							<Line
								width={TITLE_WIDTHS[index % TITLE_WIDTHS.length]}
								className="d-none d-md-inline-block"
							/>
							<span className="d-md-none">
								<Line width="col-11" />
								<br />
								<Line width={TITLE_WIDTHS[index % TITLE_WIDTHS.length]} />
							</span>
						</span>
					</h1>
					<div className="blog-item__meta">
						{range(badges).map((badge) => (
							<span
								key={badge}
								className="badge bg-dark me-1 placeholder"
								style={{ width: BADGE_WIDTHS[badge % BADGE_WIDTHS.length] }}
							>
								&nbsp;
							</span>
						))}
					</div>
				</div>
				{thumbnail && (
					<div className="blog-type-list__blog-thumbnail-wrapper has-image d-none d-md-block d-lg-block d-xl-block d-xxl-block">
						<span
							className="placeholder blog-type-list__blog-thumbnail"
							style={{ width: 83, height: 63 }}
						/>
					</div>
				)}
				<OptionsSkeleton />
			</div>
		</li>
	);
};

export const OptionsSkeleton = () => {
	return (
		<div className="blog-actions-ellipsis-menu">
			<span className="ellipsis-menu">
				<div className="dropdown">
					<span className="dropdown-toggle btn btn-secondary disabled">
						Options
					</span>
				</div>
			</span>
		</div>
	);
};

export const CompactRowSkeleton = ({ index = 0 }) => {
	return (
		<li className="list-group-item">
			<div className="float-start">
				<span
					className="placeholder"
					style={{ width: `${12 + (index % 4) * 4}ch` }}
				/>
			</div>
			<div className="float-end">
				<div className="blog-item__panel">
					<OptionsSkeleton />
				</div>
			</div>
		</li>
	);
};

export const PaginationSkeleton = ({ limit = 10 }) => {
	return (
		<nav
			className="pagination-container d-flex align-items-center justify-content-end placeholder-glow"
			aria-hidden="true"
		>
			<select
				className="form-select form-select-sm d-none d-md-block d-lg-block d-xl-block d-xxl-block p-2"
				defaultValue={String(limit)}
				disabled
				tabIndex={-1}
			>
				<option value={String(limit)}>{limit}</option>
			</select>
			<ul className="pagination justify-content-end m-0 my-1 mx-1">
				<li className="page-item disabled">
					<span className="page-link">&laquo;&nbsp;First</span>
				</li>
				<li className="page-item disabled">
					<span className="page-link">&lsaquo;&nbsp;</span>
				</li>
				<li className="page-item disabled d-none d-md-block d-lg-block d-xl-block d-xxl-block">
					<span className="page-link">
						<span className="placeholder" style={{ width: "1ch" }} />
					</span>
				</li>
				<li className="page-item disabled">
					<span className="page-link">&rsaquo;&nbsp;</span>
				</li>
				<li className="page-item disabled">
					<span className="page-link">&raquo;&nbsp;Last</span>
				</li>
			</ul>
		</nav>
	);
};

export const ListSkeleton = ({
	section = "",
	pageText = NFA_SECTIONS[section]?.pageText ?? "",
	addNew = NFA_SECTIONS[section]?.addNew ?? true,
	bulk = NFA_SECTIONS[section]?.bulk ?? [],
	rows = 10,
	compact = false,
	thumbnail = NFA_SECTIONS[section]?.thumbnail ?? true,
	badges = NFA_SECTIONS[section]?.badges ?? 2,
	totals = NFA_SECTIONS[section]?.totals ?? 0,
	countDocs = false,
	row,
}) => {
	const count = rowCountOf(rows);
	const Row = row ?? (compact ? CompactRowSkeleton : ListRowSkeleton);

	return (
		<>
			<LoadingStatus text={`Loading ${pageText || "results"}...`} />
			<ListHeaderSkeleton
				pageText={pageText}
				addNew={addNew}
				bulk={bulk}
				countDocs={countDocs}
			/>
			{totals > 0 && <TotalsSkeleton cells={totals} />}
			<ul
				className="list-group list-group-flush placeholder-glow"
				aria-hidden="true"
			>
				{range(count).map((index) => (
					<Row
						key={index}
						index={index}
						thumbnail={thumbnail}
						badges={badges}
					/>
				))}
				<li className="list-group-item">
					<span className="placeholder" style={{ width: "4ch" }} />
				</li>
			</ul>
			<PaginationSkeleton limit={Number(rows) || 10} />
		</>
	);
};

export const ListPageSkeleton = ({ section = "", rows = 10 }) => {
	return (
		<div className="container-fluid px-0">
			<NFAStatusesMenu
				allLink={`/nfabusiness/${section}`}
				{...menuLinksOf(section)}
			/>
			<div className="card rounded-0">
				<ListSkeleton section={section} rows={rows} />
			</div>
		</div>
	);
};

const SidebarFormSkeleton = () => {
	return (
		<div className="row">
			<div className="col">
				<FieldSkeleton index={0} />
				<EditorSkeleton />
				<div className="row">
					{range(3).map((index) => (
						<div key={index} className="col">
							<FieldSkeleton index={index + 1} />
						</div>
					))}
				</div>
				<FieldSkeleton index={4} />
			</div>
			<div className="col-lg-3">
				{range(4).map((index) => (
					<FieldSkeleton key={index} index={index + 2} />
				))}
				<br />
				<FormButtonsSkeleton />
			</div>
		</div>
	);
};

const GridFormSkeleton = () => {
	return (
		<div className="row">
			{range(4).map((column) => (
				<div key={column} className="col-lg-6">
					<h6 className="display-6">
						<Line width="col-4" />
					</h6>
					{range(column < 2 ? 5 : 2).map((index) => (
						<FieldSkeleton key={index} index={index + column} />
					))}
				</div>
			))}
			<div className="col">
				<EditorSkeleton height={160} />
				<FormButtonsSkeleton />
			</div>
		</div>
	);
};

const PlainFormSkeleton = () => {
	return (
		<>
			{range(3).map((row) => (
				<div key={row} className="row">
					{range(2).map((index) => (
						<div key={index} className="col">
							<FieldSkeleton index={row * 2 + index} />
						</div>
					))}
				</div>
			))}
			<FormButtonsSkeleton />
		</>
	);
};

export const FormButtonsSkeleton = () => {
	return (
		<div className="clearfix">
			<span className="btn btn-secondary btn-sm disabled">Submit</span>
			<span className="btn btn-secondary btn-sm float-end disabled">Reset</span>
		</div>
	);
};

const FORM_LAYOUTS = {
	sidebar: SidebarFormSkeleton,
	grid: GridFormSkeleton,
	plain: PlainFormSkeleton,
};

export const FormSkeleton = ({ variant = "sidebar" }) => {
	const Layout = FORM_LAYOUTS[variant] ?? SidebarFormSkeleton;

	return (
		<div className="container-fluid px-0">
			<LoadingStatus text="Loading form..." />
			<div className="placeholder-glow" aria-hidden="true">
				<Layout />
			</div>
		</div>
	);
};

export const JobsListSkeleton = ({ rows = 10 }) => {
	return (
		<ListSkeleton pageText="Jobs" bulk={TRASH_AND_DELETE} rows={rows} compact />
	);
};

export const TextCardSkeleton = ({ lines = 3 }) => {
	return (
		<div className="card rounded-0 mb-3">
			<div className="card-header">
				<div className="d-flex align-items-center my-2">
					<span className="placeholder col-4">&nbsp;</span>
				</div>
			</div>
			<div className="card-body">
				{range(lines).map((index) => (
					<Line
						key={index}
						width={TEXT_WIDTHS[index % TEXT_WIDTHS.length]}
						className="d-block mb-2"
					/>
				))}
			</div>
		</div>
	);
};

const DetailReadSkeleton = ({ section = "", rows = 10 }) => {
	return (
		<div className="row">
			<div className="col-lg-10">
				<TextCardSkeleton />
				{section === "companies" && (
					<div className="card rounded-0 mb-3">
						<JobsListSkeleton rows={rows} />
					</div>
				)}
			</div>
			<div className="col-xl-2 col-lg-2 col-md-2 col-sm-12 col-xs-12 d-none d-sm-none d-md-none d-lg-block dm-xl-block">
				<figure className="mb-3 bg-dark p-3">
					<span
						className="placeholder d-block w-100"
						style={{ aspectRatio: "440 / 570" }}
					/>
				</figure>
			</div>
		</div>
	);
};

const ArticleReadSkeleton = () => {
	return (
		<div className="row">
			<div className="col-lg-12">
				<article>
					<section className="mb-5">
						{range(12).map((index) => (
							<Line
								key={index}
								width={TEXT_WIDTHS[index % TEXT_WIDTHS.length]}
								className="d-block mb-2"
							/>
						))}
					</section>
				</article>
			</div>
		</div>
	);
};

const EmailReadSkeleton = () => {
	return (
		<div className="row g-3 g-xl-4 align-items-start">
			<div className="col-xl-8 col-xxl-9">
				<div className="card">
					<div className="card-header bg-transparent py-3">
						<Line width="col-5" />
					</div>
					<div className="card-body">
						<div className="d-flex align-items-center gap-3 mb-4">
							<span
								className="placeholder rounded-circle flex-shrink-0"
								style={{ width: 40, height: 40 }}
							/>
							<div className="flex-grow-1">
								<Line width="col-4" className="d-block mb-2" />
								<Line width="col-3" className="d-block" />
							</div>
						</div>
						{range(6).map((index) => (
							<Line
								key={index}
								width={TEXT_WIDTHS[index % TEXT_WIDTHS.length]}
								className="d-block mb-2"
							/>
						))}
					</div>
				</div>
			</div>
			<div className="col-xl-4 col-xxl-3">
				<div className="card">
					<div className="card-header bg-transparent py-3">
						<Line width="col-3" />
					</div>
					<div className="card-body">
						<div className="d-flex align-items-center gap-3 mb-4">
							<span
								className="placeholder rounded-circle flex-shrink-0"
								style={{ width: 48, height: 48 }}
							/>
							<div className="flex-grow-1">
								<Line width="col-6" className="d-block mb-2" />
								<Line width="col-8" className="d-block" />
							</div>
						</div>
						{range(6).map((index) => (
							<Line key={index} width="col-12" className="d-block mb-2" />
						))}
					</div>
				</div>
			</div>
		</div>
	);
};

const SheetReadSkeleton = () => {
	return (
		<div className="row">
			{range(3).map((column) => (
				<div key={column} className="col-lg-4">
					<h6 className="display-6">
						<Line width="col-5" />
					</h6>
					{range(5).map((index) => (
						<FieldSkeleton key={index} index={index + column} />
					))}
				</div>
			))}
		</div>
	);
};

const READ_LAYOUTS = {
	detail: DetailReadSkeleton,
	article: ArticleReadSkeleton,
	email: EmailReadSkeleton,
	sheet: SheetReadSkeleton,
};

export const ReadSkeleton = ({
	variant = "detail",
	section = "",
	rows = 10,
}) => {
	const Layout = READ_LAYOUTS[variant] ?? DetailReadSkeleton;

	return (
		<div className="container-fluid px-0">
			<LoadingStatus />
			<div className="placeholder-glow" aria-hidden="true">
				<Layout section={section} rows={rows} />
			</div>
		</div>
	);
};
