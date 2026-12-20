"use client";
import { useRouter } from "next/navigation";
import { useResolved } from "@/helpers/useresolved";
import { isFailure, safeFetch } from "@/helpers/filemanagerhelpers";
import DeleteAllModal from "@/components/global/deleteallmodal";
import LocalDate from "@/components/global/localdate";

const DELETE_ENDPOINT = "/noadmin/ffls/deleteall/permanently";

const count = (value) => Number(value || 0).toLocaleString("en-US");

const Stat = ({ label, value, help = "", tone = "" }) => {
	return (
		<div className="col-6 col-lg-3 mb-3 mb-lg-0">
			<div className={`display-6 ${tone}`.trim()}>{value}</div>
			<div className="fw-semibold">{label}</div>
			{help && <small className="d-block">{help}</small>}
		</div>
	);
};

const FflStatus = ({ status }) => {
	const router = useRouter();
	const resolved = useResolved(status);
	const failed = isFailure(resolved);
	const data = failed ? {} : resolved?.data || {};
	const total = Number(data.total || 0);
	const months = Array.isArray(data.listMonths) ? data.listMonths : [];

	const emptyList = async () => {
		const res = await safeFetch(DELETE_ENDPOINT, "DELETE", "no-cache");
		if (!isFailure(res)) router.refresh();
		return res;
	};

	return (
		<div className="card rounded-0 mb-3">
			<div className="card-header d-flex align-items-center justify-content-between">
				<span className="btn btn-link btn-sm pe-none">
					Federal Firearms Licensees
				</span>
				<DeleteAllModal
					action={emptyList}
					text="Empty the list"
					message="You are about to delete every licensee the API has imported. Lookups answer 'not imported yet' until a list is imported again."
					disabled={failed || total === 0}
					allowForce={false}
				/>
			</div>
			<div className="card-body">
				{failed ? (
					<div className="alert alert-warning py-2 px-3 mb-0">
						{resolved?.message || "The licensee list could not be read."}
						<div className="mt-1">
							The import routes live under&nbsp;
							<code>/noadmin/ffls</code>, so an API that has not deployed them
							yet answers like this.
						</div>
					</div>
				) : (
					<>
						<div className="row">
							<Stat label="Licensees" value={count(total)} />
							<Stat
								label="Expired"
								value={count(data.expired)}
								tone={data.expired > 0 ? "text-warning" : ""}
								help="Past the end of the month on their license"
							/>
							<Stat
								label="List month"
								value={data.lastImportedMonth || "None"}
								help="The month every row was last seen in"
							/>
							<Stat
								label="Imported"
								value={
									data.lastImportedAt ? (
										<LocalDate value={data.lastImportedAt} />
									) : (
										"Never"
									)
								}
								help="ATF publishes a new list every month"
							/>
						</div>
						{months.length > 0 && (
							<div className="mt-3">
								{months.map((entry) => (
									<span
										key={entry.listMonth}
										className={`badge me-1 ${
											entry.listMonth === data.lastImportedMonth
												? "bg-primary"
												: "bg-dark"
										}`}
									>
										{entry.listMonth}&nbsp;-&nbsp;{count(entry.count)}
									</span>
								))}
							</div>
						)}
						{total === 0 && (
							<div className="alert alert-secondary py-2 px-3 mt-3 mb-0">
								Nothing has been imported yet, so a license number lookup
								answers that the list is missing rather than that the dealer is
								unlicensed.
							</div>
						)}
					</>
				)}
			</div>
		</div>
	);
};

export default FflStatus;
