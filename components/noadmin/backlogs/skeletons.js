import { ISSUE_COLUMNS, ISSUE_VIEWS } from "@/helpers/issueboard";
import { LoadingStatus, range } from "@/components/nfabusiness/skeletons";

export const BOARD_STYLE = {
	height: "max(28rem, calc(100vh - 20rem))",
	scrollSnapType: "x proximity",
	contain: "inline-size",
};

export const COLUMN_STYLE = {
	flex: "1 0 15.5rem",
	scrollSnapAlign: "start",
};

const TITLE_WIDTHS = ["85%", "60%", "75%", "50%", "90%"];
const TYPE_WIDTHS = ["4ch", "6ch", "5ch"];

export const IssueColumnHeader = ({ column = {}, titleId, count }) => {
	return (
		<header className="d-flex align-items-start gap-2 px-3 pt-3 pb-2">
			<span
				aria-hidden
				className="flex-shrink-0 rounded-circle"
				style={{
					width: "0.75rem",
					height: "0.75rem",
					marginTop: "0.3rem",
					border: `2px solid ${column.color}`,
					backgroundColor: `${column.color}26`,
				}}
			/>
			<div style={{ minWidth: 0 }}>
				<h2
					id={titleId}
					className="h6 fw-semibold mb-0 d-flex align-items-center gap-2"
				>
					{column.label}
					<span className="badge bg-secondary rounded-pill border fw-normal">
						{count ?? (
							<span className="placeholder-glow">
								<span className="placeholder" style={{ width: "1ch" }} />
							</span>
						)}
						<span className="visually-hidden"> issues</span>
					</span>
				</h2>
				<p className="small mb-0">{column.description}</p>
			</div>
		</header>
	);
};

export const IssueCardSkeleton = ({ index = 0 }) => {
	return (
		<li className="card" aria-hidden="true">
			<div className="card-body d-flex flex-column gap-2 p-2 placeholder-glow">
				<div className="d-flex align-items-center justify-content-between gap-2">
					<span className="small d-inline-flex align-items-center gap-1">
						<span
							className="placeholder rounded-circle"
							style={{ width: "1em", height: "1em" }}
						/>
						<span
							className="placeholder"
							style={{ width: TYPE_WIDTHS[index % TYPE_WIDTHS.length] }}
						/>
					</span>
					<span className="small px-1">
						<span className="placeholder" style={{ width: "1.25em" }} />
					</span>
				</div>
				<span className="fw-semibold lh-sm">
					<span
						className="placeholder"
						style={{ width: TITLE_WIDTHS[index % TITLE_WIDTHS.length] }}
					/>
				</span>
				<div className="d-flex flex-wrap align-items-center gap-2 small">
					<span className="placeholder" style={{ width: "5ch" }} />
					<span className="placeholder rounded-pill" style={{ width: "3ch" }} />
					<span className="ms-auto d-inline-flex align-items-center gap-2">
						<span
							className="placeholder rounded-circle"
							style={{ width: 20, height: 20 }}
						/>
						<span className="placeholder" style={{ width: "9ch" }} />
					</span>
				</div>
			</div>
		</li>
	);
};

export const IssueCardsSkeleton = ({ count = 3, label = "issues" }) => {
	return (
		<>
			<LoadingStatus text={`Loading ${label}...`} />
			<ul className="list-unstyled d-flex flex-column gap-2 mb-0">
				{range(count).map((index) => (
					<IssueCardSkeleton key={index} index={index} />
				))}
			</ul>
		</>
	);
};

const ColumnSkeleton = ({ column, index }) => {
	return (
		<section
			className="position-relative d-flex flex-column rounded-3 border bg-body-tertiary"
			style={COLUMN_STYLE}
			aria-label={column.label}
		>
			<IssueColumnHeader column={column} />
			<div className="flex-grow-1 overflow-hidden px-2 pb-2">
				<ul className="list-unstyled d-flex flex-column gap-2 mb-0 pt-1">
					{range(3 - (index % 2)).map((card) => (
						<IssueCardSkeleton key={card} index={card + index} />
					))}
				</ul>
			</div>
			<footer className="px-2 pb-2">
				<span className="btn btn-link btn-sm w-100 text-start text-body-secondary text-decoration-none disabled">
					<i aria-hidden className="fa-solid fa-plus me-2" />
					Add item
				</span>
			</footer>
		</section>
	);
};

export const IssueBoardSkeleton = () => {
	return (
		<div className="card rounded-0 mb-1" aria-busy="true">
			<LoadingStatus text="Loading issues board..." />
			<div className="card-header d-flex flex-wrap align-items-center gap-2">
				<div className="btn-group btn-group-sm" aria-hidden="true">
					{ISSUE_VIEWS.map((option, index) => (
						<span
							key={option.id}
							className={`btn disabled ${index === 0 ? "btn-dark" : "btn-outline-dark"}`}
						>
							<i aria-hidden className={`${option.icon} me-1`} />
							{option.label}
						</span>
					))}
				</div>
				<div
					className="flex-grow-1 ms-auto"
					style={{ maxWidth: "20rem" }}
					aria-hidden="true"
				>
					<input
						type="search"
						className="form-control form-control-sm"
						placeholder="Filter by title"
						disabled
						tabIndex={-1}
					/>
				</div>
			</div>
			<div className="card-body p-2">
				<p className="small text-body-secondary mb-2 placeholder-glow">
					<span className="placeholder col-4" />
				</p>
				<div className="d-flex gap-2 overflow-hidden pb-1" style={BOARD_STYLE}>
					{ISSUE_COLUMNS.map((column, index) => (
						<ColumnSkeleton key={column.id} column={column} index={index} />
					))}
				</div>
			</div>
		</div>
	);
};

export const BacklogReadSkeleton = () => {
	return (
		<div className="container-fluid px-0">
			<div className="row">
				<div className="col-lg-12">
					<div
						className="card rounded-0 mb-1 placeholder-glow"
						aria-hidden="true"
					>
						<div className="card-header">
							<span className="placeholder col-3" />
						</div>
						<div className="card-body">
							<span className="placeholder col-12" />
							<span className="placeholder col-10" />
							<span className="placeholder col-6" />
						</div>
					</div>
					<IssueBoardSkeleton />
				</div>
			</div>
		</div>
	);
};
