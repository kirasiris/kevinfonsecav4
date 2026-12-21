import { PEN_PANES } from "@/helpers/snippetpen";
import { LoadingStatus, range } from "@/components/nfabusiness/skeletons";

const TITLE_WIDTHS = ["col-8", "col-6", "col-7", "col-5", "col-9"];

const HeaderPlaceholder = () => {
	return (
		<header className="bg-secondary border-bottom py-5 mb-4" aria-hidden="true">
			<div className="container">
				<div className="row my-5">
					<div className="col-lg-12 text-center placeholder-glow">
						<span className="placeholder col-5" style={{ height: "3rem" }} />
					</div>
				</div>
			</div>
		</header>
	);
};

export const PenCardSkeleton = ({ index = 0, fullWidth = false }) => {
	return (
		<div className={fullWidth ? "col-12" : "col"} aria-hidden="true">
			<div className="pen-card h-100 placeholder-glow">
				<div
					className={`pen-card-preview${fullWidth ? " pen-card-preview--tall" : ""}`}
				>
					<span className="placeholder d-block w-100 h-100" />
				</div>
				<div className="pen-card-body">
					<h2 className="h6 mb-1">
						<span
							className={`placeholder ${TITLE_WIDTHS[index % TITLE_WIDTHS.length]}`}
						/>
					</h2>
					<p className="pen-card-text mb-0">
						<span className="placeholder col-12" />
						<span className="placeholder col-7" />
					</p>
					<div className="pen-card-footer">
						<span
							className="placeholder rounded-circle"
							style={{ width: "1.5rem", height: "1.5rem" }}
						/>
						<span className="placeholder col-4" />
					</div>
				</div>
			</div>
		</div>
	);
};

export const PenCardsSkeleton = ({ count = 10, label = "snippets" }) => {
	return (
		<>
			<LoadingStatus text={`Loading ${label}...`} />
			{range(count).map((index) => (
				<PenCardSkeleton key={index} index={index} />
			))}
		</>
	);
};

export const PenGridSkeleton = ({ count = 10, label = "snippets" }) => {
	return (
		<div className="row row-cols-1 row-cols-md-2 g-4">
			<PenCardsSkeleton count={count} label={label} />
		</div>
	);
};

export const PenSkeleton = ({ editors = true, resultHeight = "26rem" }) => {
	return (
		<div className="pen" aria-hidden="true">
			<div className="pen-bar placeholder-glow">
				<div className="me-auto w-50">
					<span className="placeholder col-6 d-block mb-1" />
					<span className="placeholder col-4 d-block" />
				</div>
				{PEN_PANES.map((pane) => (
					<span key={pane.id} className="pen-btn disabled">
						<span
							aria-hidden
							className="pen-dot"
							style={{ backgroundColor: pane.color }}
						/>
						{pane.label}
					</span>
				))}
			</div>
			<div className="pen-body">
				{editors && (
					<div className="pen-editors" style={{ "--pen-cols": 3 }}>
						{PEN_PANES.map((pane) => (
							<section key={pane.id} className="pen-pane">
								<header className="pen-pane-header">
									<span
										aria-hidden
										className="pen-dot"
										style={{ backgroundColor: pane.color }}
									/>
									{pane.label}
								</header>
								<div className="pen-pane-loading" />
							</section>
						))}
					</div>
				)}
				<div className="pen-result">
					<div
						className="pen-frame pen-frame--loading"
						style={{ height: resultHeight }}
					/>
				</div>
			</div>
		</div>
	);
};

export const SnippetsPageSkeleton = ({ count = 10, sidebar = null }) => {
	return (
		<>
			<HeaderPlaceholder />
			<section className="py-5">
				<div className="container">
					<div className="row">
						<div className="col-lg-8">
							<div className="row row-cols-1 g-4 mb-4">
								<PenCardSkeleton fullWidth={true} />
							</div>
							<PenGridSkeleton count={count} label="snippets" />
						</div>
						{sidebar}
					</div>
				</div>
			</section>
		</>
	);
};

export const PenPageSkeleton = ({ editors = true, header = true }) => {
	return (
		<>
			{header && <HeaderPlaceholder />}
			{header ? (
				<section className="py-5">
					<div className="container">
						<LoadingStatus text="Loading snippet..." />
						<PenSkeleton editors={editors} />
					</div>
				</section>
			) : (
				<>
					<LoadingStatus text="Loading snippet..." />
					<PenSkeleton editors={editors} resultHeight="calc(100vh - 4.25rem)" />
				</>
			)}
		</>
	);
};
