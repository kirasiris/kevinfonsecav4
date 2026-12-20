import {
	Line,
	LoadingStatus,
	OptionsSkeleton,
	TextCardSkeleton,
	range,
	rowCountOf,
} from "@/components/nfabusiness/skeletons";

const LIST_BUTTONS = [
	{ text: "Add new", className: "btn-primary" },
	{ text: "Trash all", className: "btn-danger" },
	{ text: "Delete all permanently", className: "btn-dark" },
];

export const FILE_MANAGERS = {
	chapters: {
		title: "Chapters Manager",
		capture: ["Open Camera"],
		layout: "rows",
		buttons: LIST_BUTTONS,
	},
	songs: {
		title: "Songs Manager",
		capture: ["Open Microphone"],
		layout: "grid",
		buttons: LIST_BUTTONS,
	},
	videos: {
		title: "Video Manager",
		upload: "Upload Video",
		capture: ["Open Camera"],
		layout: "rows",
		buttons: LIST_BUTTONS,
	},
	lessons: {
		title: "Lessons Manager",
		capture: ["Open Camera"],
		layout: "rows",
		buttons: LIST_BUTTONS,
	},
	files: {
		title: "Multimedia Manager",
		capture: ["Open Camera", "Open Microphone"],
		layout: "grid",
		buttons: [
			{ text: "Delete all unused permanently", className: "btn-danger" },
			{ text: "Delete all permanently", className: "btn-dark" },
		],
	},
	themes: {
		title: "Theme Files Manager",
		capture: ["Open Camera"],
		layout: "grid",
	},
	realestates: {
		title: "Real Estate Files Manager",
		capture: ["Open Camera"],
		layout: "grid",
	},
	acquisitionsdisposals: {
		title: "Acquisition / Disposal Files",
		capture: ["Open Camera"],
		layout: "grid",
	},
};

const MAX_GRID_CARDS = 8;
const ROW_TITLE_WIDTHS = ["14ch", "22ch", "18ch", "26ch", "16ch", "20ch"];
const BADGE_WIDTHS = ["2rem", "4.5rem", "5.5rem", "4rem", "3.5rem"];
const INSTRUCTION_WIDTHS = ["col-7", "col-5", "col-8", "col-6"];

const ManagerFrame = ({ children }) => {
	return (
		<>
			<LoadingStatus text="Loading files..." />
			<div className="placeholder-glow" aria-hidden="true">
				{children}
			</div>
		</>
	);
};

const Badge = ({ index = 0, className = "bg-secondary" }) => {
	return (
		<span
			className={`badge ${className} me-1 placeholder`}
			style={{ width: BADGE_WIDTHS[index % BADGE_WIDTHS.length] }}
		>
			&nbsp;
		</span>
	);
};

export const FileRowSkeleton = ({ index = 0 }) => {
	return (
		<li className="list-group-item d-flex flex-wrap justify-content-between align-items-center gap-2">
			<span
				className="placeholder"
				style={{ width: ROW_TITLE_WIDTHS[index % ROW_TITLE_WIDTHS.length] }}
			/>
			<div className="blog-item__meta d-flex flex-wrap align-items-center gap-1">
				{range(4).map((badge) => (
					<Badge
						key={badge}
						index={badge}
						className={badge === 0 ? "bg-secondary" : "bg-dark"}
					/>
				))}
			</div>
			<div className="blog-item__panel d-flex flex-wrap align-items-center gap-1">
				<Badge index={3} className="bg-info" />
				<Badge index={4} />
				<OptionsSkeleton />
			</div>
		</li>
	);
};

export const FileCardSkeleton = ({ index = 0 }) => {
	return (
		<div className="col-12 col-sm-6 col-md-4 col-lg-3">
			<div className="card rounded-0">
				<div className="card-header d-flex justify-content-between align-items-center py-2">
					<div className="d-flex align-items-center gap-2">
						<span className="badge bg-secondary">{index + 1}</span>
						<span className="placeholder" style={{ width: "1rem" }} />
					</div>
					<Badge index={index + 1} className="bg-dark" />
				</div>
				<div className="card-body p-2">
					<span className="placeholder d-block w-100" style={{ height: 150 }} />
				</div>
				<div className="card-footer py-2">
					<Line width="col-6" className="d-block mb-1 small" />
					<div className="d-flex justify-content-between align-items-center gap-2">
						<span className="placeholder small" style={{ width: "5ch" }} />
						<div className="d-flex gap-1">
							<span className="btn btn-secondary btn-sm py-0 disabled">
								...
							</span>
							<span className="btn btn-danger btn-sm py-0 disabled">
								<i aria-hidden className="fa-regular fa-trash-can" />
							</span>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
};

// Rows sit inside the list card; the grid is the card's next sibling.
const FileItems = ({ layout = "rows", rows = 10, className = "", ...rest }) => {
	const count = rowCountOf(rows);
	if (layout === "grid") {
		return (
			<div className={`row g-3 ${className}`.trim()} {...rest}>
				{range(Math.min(count, MAX_GRID_CARDS)).map((index) => (
					<FileCardSkeleton key={index} index={index} />
				))}
			</div>
		);
	}
	return (
		<ul className={`list-group list-group-flush ${className}`.trim()} {...rest}>
			{range(count).map((index) => (
				<FileRowSkeleton key={index} index={index} />
			))}
		</ul>
	);
};

// Shown by a manager while its first page is fetched in the browser. The list
// element itself carries the glow so it stays a direct child of `.card`.
export const FileItemsSkeleton = ({ layout = "rows", rows = 10 }) => {
	return (
		<>
			<LoadingStatus text="Loading files..." />
			<FileItems
				layout={layout}
				rows={rows}
				className="placeholder-glow"
				aria-hidden="true"
			/>
		</>
	);
};

const UploaderCardSkeleton = ({ manager }) => {
	const buttons = [
		{
			text: manager.upload ?? "Upload Files",
			icon: "fa-upload",
			className: "btn-primary",
		},
		...manager.capture.map((text) => ({
			text,
			icon: text.includes("Microphone") ? "fa-microphone" : "fa-camera",
			className: text.includes("Microphone") ? "btn-warning" : "btn-success",
		})),
	];
	const column =
		buttons.length > 2 ? "col-12 col-md-6 col-lg-3" : "col-12 col-md-4";

	return (
		<div className="mb-1">
			<div className="card rounded-0 mb-1">
				<div className="card-header">
					<h4 className="mb-0 d-flex align-items-center gap-2">
						<i aria-hidden className="fa-solid fa-upload" />
						{manager.title}
					</h4>
				</div>
				<div className="card-body">
					<div className="row g-3 mb-3">
						{buttons.map((button) => (
							<div key={button.text} className={column}>
								<span
									className={`btn ${button.className} w-100 d-flex align-items-center justify-content-center gap-2 disabled`}
								>
									<i aria-hidden className={`fa-solid ${button.icon}`} />
									{button.text}
								</span>
							</div>
						))}
						<div className={column}>
							<div className="bg-light rounded p-2 text-center">
								<small className="text-muted">0 files • 0 Bytes</small>
							</div>
						</div>
					</div>
					<div className="text-center py-5 rounded admin-multimedia-manager">
						<Line width="col-6" className="d-block mx-auto mb-2" />
						<Line width="col-3" className="d-block mx-auto" />
					</div>
					<div className="mt-4 p-3 rounded admin-multimedia-manager">
						<h6 className="fw-bold mb-2">Instructions</h6>
						{INSTRUCTION_WIDTHS.map((width) => (
							<Line key={width} width={width} className="d-block mb-2" />
						))}
					</div>
				</div>
			</div>
		</div>
	);
};

const ListHeaderSkeleton = ({ manager }) => {
	return (
		<div className="card-header">
			<div className="float-start">
				<div className="d-none d-md-block">
					<input
						type="search"
						className="form-control"
						placeholder="Search by title"
						disabled
						tabIndex={-1}
					/>
				</div>
			</div>
			<div className="float-end my-1">
				{manager.buttons ? (
					<div className="btn-group">
						{manager.buttons.map((button) => (
							<span
								key={button.text}
								className={`btn ${button.className} btn-sm disabled`}
							>
								{button.text}
							</span>
						))}
					</div>
				) : (
					<span
						className="badge bg-light text-dark placeholder"
						style={{ width: "4rem" }}
					>
						&nbsp;
					</span>
				)}
			</div>
		</div>
	);
};

const ManagerBody = ({ manager, rows }) => {
	const isGrid = manager.layout === "grid";
	return (
		<>
			<UploaderCardSkeleton manager={manager} />
			<div className="card rounded-0 mb-1">
				<ListHeaderSkeleton manager={manager} />
				{!isGrid && <FileItems rows={rows} />}
			</div>
			{isGrid && <FileItems layout="grid" rows={rows} />}
		</>
	);
};

export const FileManagerSkeleton = ({ manager = "files", rows = 10 }) => {
	const config = FILE_MANAGERS[manager] ?? FILE_MANAGERS.files;
	return (
		<ManagerFrame>
			<ManagerBody manager={config} rows={rows} />
		</ManagerFrame>
	);
};

export const FileManagerPageSkeleton = ({ manager = "files", rows = 32 }) => {
	return (
		<div className="container-fluid px-0">
			<div className="row">
				<div className="col-lg-12">
					<FileManagerSkeleton manager={manager} rows={rows} />
				</div>
			</div>
		</div>
	);
};

const SidebarFigure = () => {
	return (
		<div className="col-xl-2 col-lg-2 col-md-2 col-sm-12 col-xs-12 d-none d-sm-none d-md-none d-lg-block dm-xl-block">
			<figure className="mb-3 bg-dark p-3">
				<span
					className="placeholder d-block w-100"
					style={{ aspectRatio: "440 / 570" }}
				/>
			</figure>
		</div>
	);
};

// Read pages whose record card sits above a media manager (anime, album,
// movie, course): the record and the manager stream separately.
export const MediaReadSkeleton = ({ manager, rows = 10 }) => {
	return (
		<div className="container-fluid px-0">
			<LoadingStatus />
			<div className="row placeholder-glow" aria-hidden="true">
				<div className="col-lg-10">
					<TextCardSkeleton />
					<ManagerBody manager={FILE_MANAGERS[manager]} rows={rows} />
				</div>
				<SidebarFigure />
			</div>
		</div>
	);
};

export const ThemeReadSkeleton = () => {
	return (
		<div className="container-fluid px-0">
			<LoadingStatus />
			<div className="row placeholder-glow" aria-hidden="true">
				<div className="col-lg-12">
					<div className="row">
						<div className="col">
							<figure className="mb-4">
								<span
									className="placeholder d-block w-100"
									style={{ aspectRatio: "1200 / 900" }}
								/>
							</figure>
						</div>
						<div className="col">
							<ManagerBody manager={FILE_MANAGERS.themes} rows={4} />
						</div>
					</div>
					<TextCardSkeleton lines={6} />
				</div>
			</div>
		</div>
	);
};

export const RealEstateReadSkeleton = () => {
	return (
		<div className="container-fluid px-0">
			<LoadingStatus />
			<div className="row placeholder-glow" aria-hidden="true">
				<div className="col-lg-10">
					<span
						className="placeholder d-block w-100 mb-3"
						style={{ aspectRatio: "16 / 6" }}
					/>
					<TextCardSkeleton />
					<TextCardSkeleton lines={2} />
					<ManagerBody manager={FILE_MANAGERS.realestates} rows={4} />
				</div>
				<SidebarFigure />
			</div>
		</div>
	);
};

export const FileBrowserGridSkeleton = ({ count = 8 }) => {
	return (
		<>
			<LoadingStatus text="Loading files..." />
			<div className="row g-3 placeholder-glow" aria-hidden="true">
				{range(count).map((index) => (
					<div key={index} className="col-6 col-md-4 col-lg-3">
						<div className="card file-card h-100 shadow-sm">
							<span
								className="placeholder d-block w-100"
								style={{ height: 120 }}
							/>
							<div className="card-body p-2">
								<span
									className="placeholder small"
									style={{ width: `${50 + (index % 4) * 10}%` }}
								/>
							</div>
						</div>
					</div>
				))}
			</div>
		</>
	);
};
