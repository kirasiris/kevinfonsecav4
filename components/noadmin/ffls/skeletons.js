import AdminStatusesMenu from "@/components/global/globalstatusesmenu";
import {
	FieldSkeleton,
	Line,
	LoadingStatus,
	range,
} from "@/components/nfabusiness/skeletons";

const STAT_WIDTHS = ["5ch", "4ch", "7ch", "8ch"];

export const FflStatusSkeleton = () => {
	return (
		<div className="card rounded-0 mb-3 placeholder-glow" aria-hidden="true">
			<div className="card-header d-flex align-items-center justify-content-between">
				<span className="btn btn-link btn-sm pe-none">
					Federal Firearms Licensees
				</span>
				<span className="btn btn-danger btn-sm disabled pe-none">
					<span className="placeholder" style={{ width: "9ch" }} />
				</span>
			</div>
			<div className="card-body">
				<div className="row">
					{range(4).map((index) => (
						<div key={index} className="col-6 col-lg-3 mb-3 mb-lg-0">
							<div className="display-6">
								<span
									className="placeholder"
									style={{ width: STAT_WIDTHS[index] }}
								/>
							</div>
							<Line width="col-7" className="d-block" />
							<Line width="col-10" className="d-block mt-1" />
						</div>
					))}
				</div>
			</div>
		</div>
	);
};

export const FflSearchSkeleton = () => {
	return (
		<div className="card rounded-0 mb-3 placeholder-glow" aria-hidden="true">
			<div className="card-header">
				<span className="btn btn-link btn-sm pe-none">Look up a licensee</span>
			</div>
			<div className="card-body">
				<div className="row">
					<div className="col-lg-6">
						<FieldSkeleton index={3} />
					</div>
					<div className="col-lg-2">
						<FieldSkeleton index={4} />
					</div>
					<div className="col-lg-4">
						<FieldSkeleton index={5} />
					</div>
				</div>
				<Line width="col-4" className="d-block mb-3" />
				<span className="btn btn-secondary btn-sm disabled pe-none">
					<span className="placeholder" style={{ width: "6ch" }} />
				</span>
			</div>
		</div>
	);
};

export const FflImportSkeleton = () => {
	return (
		<div className="card rounded-0 placeholder-glow" aria-hidden="true">
			<div className="card-header">
				<span className="btn btn-link btn-sm pe-none">
					Import a monthly list
				</span>
			</div>
			<div className="card-body">
				<div className="row">
					<div className="col-lg-6">
						<FieldSkeleton index={0} />
					</div>
					<div className="col-lg-3">
						<FieldSkeleton index={1} />
					</div>
					<div className="col-lg-3">
						<FieldSkeleton index={2} />
					</div>
				</div>
				<Line width="col-5" className="d-block mb-3" />
				<span className="btn btn-secondary btn-sm disabled pe-none">
					<span className="placeholder" style={{ width: "11ch" }} />
				</span>
			</div>
		</div>
	);
};

export const FflPageSkeleton = () => {
	return (
		<div className="container-fluid px-0">
			<LoadingStatus text="Loading the licensee list..." />
			<AdminStatusesMenu allLink="/noadmin/ffls" />
			<FflStatusSkeleton />
			<FflSearchSkeleton />
			<FflImportSkeleton />
		</div>
	);
};
