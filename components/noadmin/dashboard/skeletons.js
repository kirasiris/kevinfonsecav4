import { HeaderSkeleton } from "@/components/blog/skeletons";

const range = (count) => Array.from({ length: count }, (_, index) => index);

const BAR_HEIGHTS = [38, 62, 45, 80, 55, 70, 30, 90, 50, 66, 42, 74];
const ROW_WIDTHS = ["92%", "76%", "64%", "51%", "40%", "28%"];
const LIST_WIDTHS = ["col-9", "col-7", "col-10", "col-6", "col-8", "col-11"];

// Bootstrap's .form-control height, so skeleton inputs line up with real ones.
const INPUT_HEIGHT = "calc(1.5em + 0.75rem + 2px)";

export const StatSkeleton = () => {
	return (
		<>
			<span className="visually-hidden">Loading...</span>
			<span className="placeholder-glow" aria-hidden="true">
				<span className="placeholder" style={{ width: "3ch" }} />
			</span>
		</>
	);
};

export const SubtextSkeleton = () => {
	return (
		<span className="placeholder-glow" aria-hidden="true">
			<span className="placeholder col-8" />
		</span>
	);
};

export const ChartSkeleton = ({ height = 300, variant = "bars" }) => {
	const ring = Math.min(height - 64, 200);

	return (
		<>
			<span className="visually-hidden">Loading...</span>
			<div className="placeholder-glow" style={{ height }} aria-hidden="true">
				{variant === "bars" && (
					<div className="d-flex align-items-end gap-2 h-100 pb-4">
						{BAR_HEIGHTS.map((barHeight, index) => (
							<span
								key={index}
								className="placeholder flex-fill rounded-top"
								style={{ height: `${barHeight}%` }}
							/>
						))}
					</div>
				)}
				{variant === "rows" && (
					<div className="d-flex flex-column justify-content-around h-100">
						{ROW_WIDTHS.map((width) => (
							<span
								key={width}
								className="placeholder rounded-end"
								style={{ width, height: "1rem" }}
							/>
						))}
					</div>
				)}
				{variant === "ring" && (
					<div className="d-flex flex-column align-items-center justify-content-center gap-3 h-100">
						<span
							className="placeholder rounded-circle"
							style={{
								width: ring,
								height: ring,
								backgroundColor: "transparent",
								border: `${Math.round(ring * 0.16)}px solid currentColor`,
							}}
						/>
						<span className="placeholder col-6" />
					</div>
				)}
				{variant === "line" && (
					<span className="placeholder d-block w-100 h-100 rounded" />
				)}
			</div>
		</>
	);
};

export const ListSkeleton = ({ rows = 6 }) => {
	return (
		<>
			<span className="visually-hidden">Loading...</span>
			<ul
				className="list-group list-group-flush placeholder-glow"
				aria-hidden="true"
			>
				{range(rows).map((index) => (
					<li key={index} className="list-group-item px-0">
						<div className="d-flex justify-content-between align-items-start gap-2">
							<div className="flex-grow-1">
								<p className="small mb-0">
									<span
										className={`placeholder ${LIST_WIDTHS[index % LIST_WIDTHS.length]}`}
									/>
								</p>
								<p className="small mb-0">
									<span className="placeholder col-4" />
								</p>
							</div>
							<span className="small">
								<span className="placeholder" style={{ width: "4.5rem" }} />
							</span>
						</div>
					</li>
				))}
			</ul>
		</>
	);
};

export const FormSkeleton = () => {
	return (
		<>
			<span className="visually-hidden">Loading...</span>
			<div
				className="d-flex flex-column gap-2 placeholder-glow"
				aria-hidden="true"
			>
				<span
					className="placeholder rounded"
					style={{ height: INPUT_HEIGHT }}
				/>
				<span
					className="placeholder rounded"
					style={{ height: INPUT_HEIGHT }}
				/>
				<span className="placeholder rounded" style={{ height: "8rem" }} />
				<span
					className="btn btn-secondary btn-sm disabled placeholder align-self-start"
					style={{ width: "6rem" }}
				/>
			</div>
		</>
	);
};

export const CardSkeleton = ({
	colClass = `col-lg-3`,
	textClass = `display-1`,
	subtext = true,
}) => {
	return (
		<div className={`${colClass} mb-3`} aria-hidden="true">
			<div className="card h-100">
				<div className="card-header placeholder-glow">
					<span className="placeholder col-5" />
				</div>
				<div className="card-body">
					<p className={`${textClass} m-0`}>
						<StatSkeleton />
					</p>
					{subtext && (
						<p className="small mb-0">
							<SubtextSkeleton />
						</p>
					)}
				</div>
				<div className="card-footer placeholder-glow">
					<span className="btn btn-link btn-sm disabled">
						<span className="placeholder" style={{ width: "3.5rem" }} />
					</span>
				</div>
			</div>
		</div>
	);
};

export const PanelSkeleton = ({ colClasses = `col-lg-6`, children }) => {
	return (
		<div className={`${colClasses} mb-3`} aria-hidden="true">
			<div className="card h-100">
				<div className="card-header placeholder-glow">
					<span className="placeholder col-4" />
					<small className="d-block">
						<span className="placeholder col-7" />
					</small>
				</div>
				<div className="card-body">{children}</div>
			</div>
		</div>
	);
};

export const AdminDashboardSkeleton = () => {
	return (
		<div className="container-fluid px-0">
			<span className="visually-hidden" role="status">
				Loading admin dashboard...
			</span>
			<HeaderSkeleton />
			<div className="row">
				{range(4).map((index) => (
					<CardSkeleton key={index} colClass="col-lg-3" />
				))}
			</div>
			<div className="row">
				<CardSkeleton colClass="col-lg-4" subtext={false} />
				<CardSkeleton colClass="col-lg-4" subtext={false} />
				<CardSkeleton colClass="col-lg-4" />
				<CardSkeleton colClass="col-lg-12" />
			</div>
			<div className="row">
				<CardSkeleton colClass="col-6 col-md-6" textClass="display-6" />
				<CardSkeleton colClass="col-6 col-md-6" textClass="display-6" />
			</div>
			<div className="row">
				<PanelSkeleton colClasses="col-lg-8">
					<ChartSkeleton variant="bars" height={320} />
				</PanelSkeleton>
				<PanelSkeleton colClasses="col-lg-4">
					<ChartSkeleton variant="ring" height={320} />
				</PanelSkeleton>
			</div>
			<div className="row">
				<PanelSkeleton>
					<ChartSkeleton variant="line" height={300} />
				</PanelSkeleton>
				<PanelSkeleton>
					<ChartSkeleton variant="rows" height={300} />
				</PanelSkeleton>
			</div>
			<div className="row">
				<PanelSkeleton colClasses="col-lg-8">
					<ChartSkeleton variant="rows" height={320} />
				</PanelSkeleton>
				<PanelSkeleton colClasses="col-lg-4">
					<ChartSkeleton variant="ring" height={320} />
				</PanelSkeleton>
			</div>
			<div className="row">
				<PanelSkeleton colClasses="col-md-6 col-xl-4">
					<ChartSkeleton variant="ring" height={220} />
					<ListSkeleton rows={3} />
				</PanelSkeleton>
				<PanelSkeleton colClasses="col-md-6 col-xl-4">
					<ChartSkeleton variant="bars" height={340} />
				</PanelSkeleton>
				<PanelSkeleton colClasses="col-xl-4">
					<ListSkeleton rows={5} />
				</PanelSkeleton>
			</div>
			<div className="row">
				<PanelSkeleton colClasses="col-md-6 col-xl-4">
					<ChartSkeleton variant="ring" height={260} />
				</PanelSkeleton>
				<PanelSkeleton colClasses="col-md-6 col-xl-4">
					<ListSkeleton rows={6} />
				</PanelSkeleton>
				<PanelSkeleton colClasses="col-xl-4">
					<ListSkeleton rows={5} />
				</PanelSkeleton>
			</div>
			<div className="row">
				<PanelSkeleton colClasses="col-lg-2">
					<FormSkeleton />
				</PanelSkeleton>
				<PanelSkeleton colClasses="col-lg-5">
					<ListSkeleton rows={6} />
				</PanelSkeleton>
				<PanelSkeleton colClasses="col-lg-5">
					<ListSkeleton rows={6} />
				</PanelSkeleton>
			</div>
			<div className="row">
				<PanelSkeleton colClasses="col-6">
					<ListSkeleton rows={5} />
				</PanelSkeleton>
				<PanelSkeleton colClasses="col-6">
					<ListSkeleton rows={8} />
				</PanelSkeleton>
			</div>
		</div>
	);
};
