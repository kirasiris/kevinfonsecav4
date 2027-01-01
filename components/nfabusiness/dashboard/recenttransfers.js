"use client";
import { formatDate } from "@/helpers/dashboard/dashboardstats";

const RecentTransfers = ({ transfers = [] }) => {
	return (
		<>
			<ul className="list-group list-group-flush">
				<li className="list-group-item px-0 fw-semibold" aria-hidden="true">
					<div className="row g-0 align-items-center">
						<div className="col-6 col-md-5 pe-2">Received</div>
						<div className="d-none d-md-block col-md-3 pe-2">Firearm</div>
						<div className="col-3 col-md-2 pe-2">Status</div>
						<div className="col-3 col-md-2 text-end">Fee</div>
					</div>
				</li>
				{transfers.map((t) => (
					<li key={t.id} className="list-group-item px-0">
						<div className="row g-0 align-items-center">
							<div className="col-6 col-md-5 pe-2">
								<p
									className="fw-medium mb-0 text-truncate"
									title={t.receivedAt ? formatDate(t.receivedAt) : "—"}
								>
									{t.receivedAt ? formatDate(t.receivedAt) : "—"}
								</p>
							</div>
							<div className="d-none d-md-block col-md-3 pe-2 text-truncate">
								<p className="mb-0 text-truncate">{t.firearm || "Unnamed"}</p>
								<span className="visually-hidden">Details: </span>
								{t.detail}
							</div>
							<div className="col-3 col-md-2 pe-2">
								<span className="visually-hidden">Status: </span>
								<span
									className={`badge rounded-pill text-capitalize ${t.onHand ? "text-bg-primary" : "text-bg-secondary"} align-middle`}
								>
									{t.onHand ? "On hand" : "Disposed"}
								</span>
							</div>
							<div className="col-3 col-md-2 text-end">
								<span className="visually-hidden">Fee: </span>
								{t.fee || "—"}
							</div>
						</div>
					</li>
				))}
			</ul>
		</>
	);
};

export default RecentTransfers;
