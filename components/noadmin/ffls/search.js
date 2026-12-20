"use client";
import { useId, useRef, useState } from "react";
import { isFailure, safeFetch } from "@/helpers/filemanagerhelpers";
import { Pagination, useIsMounted } from "@/components/global/filemanagerui";
import { FFL_LICENSE_TYPES, normalizeFflRecord } from "@/helpers/fflhelpers";

// The same imported list the A&D form checks a number against, read the other
// way round: by name, city or state, for the book entries that carry only a
// dealer's name. The API answers 503 until a month has been imported, so an
// empty collection never reads as "this dealer is not licensed".
const SEARCH_ENDPOINT = "/global/ffls/search";
const PER_PAGE = 10;
const MINIMUM = 2;

const NOT_IMPORTED = /has not been imported/i;
const EZ_CHECK = "https://fflezcheck.atf.gov/FFLEzCheck/";

// "10" and "11" are integer-like keys, so Object.entries puts them first.
const LICENSE_TYPES = Object.entries(FFL_LICENSE_TYPES).sort(([a], [b]) =>
	a.localeCompare(b),
);

const EMPTY_FORM = { term: "", state: "", type: "", expiredOnly: false };

const count = (value) => Number(value || 0).toLocaleString("en-US");

const queryOf = ({ term, state, type, expiredOnly }, page) => {
	const params = new URLSearchParams();
	if (term) params.set("q", term);
	if (state) params.set("state", state);
	if (type) params.set("type", type);
	if (expiredOnly) params.set("expired", "true");
	params.set("page", String(page));
	params.set("limit", String(PER_PAGE));
	return params.toString();
};

const describeCriteria = ({ term, state, type, expiredOnly }) => {
	const where = [term ? `"${term}"` : "", state ? `in ${state}` : ""]
		.filter(Boolean)
		.join(" ");
	const narrowed = [
		type ? `type ${type}` : "",
		expiredOnly ? "expired only" : "",
	]
		.filter(Boolean)
		.join(", ");
	return [where, narrowed].filter(Boolean).join(", ");
};

const FflSearch = () => {
	const isMountedRef = useIsMounted();
	const fieldId = useId();
	const requestIdRef = useRef(0);

	const [form, setForm] = useState(EMPTY_FORM);
	const [search, setSearch] = useState(null);

	const update = (changes) =>
		setForm((previous) => ({ ...previous, ...changes }));

	// A criteria object the request can be re-run against, so paging uses what
	// was submitted rather than whatever has been typed since.
	const stop = () => {
		requestIdRef.current += 1;
		return requestIdRef.current;
	};

	const refuse = (criteria, message) => {
		stop();
		setSearch({
			criteria,
			page: 1,
			loading: false,
			rows: [],
			countAll: 0,
			totalPages: 1,
			message,
		});
	};

	const run = async (criteria, page) => {
		const requestId = stop();
		// The rows already on screen stay while the next page loads.
		setSearch((previous) => ({
			rows: [],
			countAll: 0,
			totalPages: 1,
			...(previous || {}),
			criteria,
			page,
			loading: true,
			message: "",
			notImported: false,
		}));

		const res = await safeFetch(
			`${SEARCH_ENDPOINT}?${queryOf(criteria, page)}`,
			"GET",
			"no-cache",
		);

		if (!isMountedRef.current || requestIdRef.current !== requestId) return;

		if (isFailure(res)) {
			setSearch({
				criteria,
				page,
				loading: false,
				rows: [],
				countAll: 0,
				totalPages: 1,
				message: res?.message || "The licensee list could not be searched.",
				notImported: NOT_IMPORTED.test(res?.message || ""),
			});
			return;
		}

		const rows = (Array.isArray(res?.data) ? res.data : []).map((row) => ({
			id: row._id || row.licenseNumber,
			...normalizeFflRecord(row),
		}));

		setSearch({
			criteria,
			page,
			loading: false,
			rows,
			countAll: Number(res?.countAll) || rows.length,
			totalPages: Math.max(Number(res?.pagination?.totalpages) || 1, 1),
			message: "",
		});
	};

	const submit = (event) => {
		event.preventDefault();

		const criteria = {
			term: form.term.trim(),
			state: form.state.trim().toUpperCase(),
			type: form.type,
			expiredOnly: form.expiredOnly,
		};

		if (!criteria.term && !criteria.state) {
			refuse(
				criteria,
				"Search for a license number, a name or a two letter state.",
			);
			return;
		}

		if (criteria.term && criteria.term.length < MINIMUM) {
			refuse(criteria, `Search for at least ${MINIMUM} characters.`);
			return;
		}

		if (criteria.state && !/^[A-Z]{2}$/.test(criteria.state)) {
			refuse(criteria, `"${criteria.state}" is not a two letter state.`);
			return;
		}

		run(criteria, 1);
	};

	const clear = () => {
		stop();
		setForm(EMPTY_FORM);
		setSearch(null);
	};

	const rows = search?.rows || [];
	const first = search ? (search.page - 1) * PER_PAGE + 1 : 0;

	return (
		<div className="card rounded-0 mb-3">
			<div className="card-header">
				<span className="btn btn-link btn-sm pe-none">Look up a licensee</span>
			</div>
			<div className="card-body">
				<form onSubmit={submit}>
					<div className="row">
						<div className="col-lg-6">
							<label htmlFor={`${fieldId}-term`} className="form-label">
								License number, business or city
							</label>
							<input
								id={`${fieldId}-term`}
								type="search"
								className="form-control"
								value={form.term}
								onChange={(e) => update({ term: e.target.value })}
								placeholder="Shootsmart"
								autoComplete="off"
							/>
							<small className="d-block mb-3">
								A whole number matches whatever the licensee renewed into, so
								one copied off an older 4473 still finds them.
							</small>
						</div>
						<div className="col-lg-2">
							<label htmlFor={`${fieldId}-state`} className="form-label">
								State
							</label>
							<input
								id={`${fieldId}-state`}
								type="text"
								className="form-control text-uppercase"
								value={form.state}
								onChange={(e) =>
									update({ state: e.target.value.toUpperCase() })
								}
								placeholder="TX"
								maxLength={2}
								autoComplete="off"
							/>
							<small className="d-block mb-3">Where the premise is.</small>
						</div>
						<div className="col-lg-4">
							<label htmlFor={`${fieldId}-type`} className="form-label">
								License type
							</label>
							<select
								id={`${fieldId}-type`}
								className="form-select"
								value={form.type}
								onChange={(e) => update({ type: e.target.value })}
							>
								<option value="">Any type</option>
								{LICENSE_TYPES.map(([code, name]) => (
									<option key={code} value={code}>
										{code}&nbsp;-&nbsp;{name}
									</option>
								))}
							</select>
							<small className="d-block mb-3">
								Types 03 and 06 cannot transfer NFA items.
							</small>
						</div>
					</div>
					<div className="form-check form-switch mb-3">
						<input
							id={`${fieldId}-expired`}
							type="checkbox"
							role="switch"
							className="form-check-input"
							checked={form.expiredOnly}
							onChange={(e) => update({ expiredOnly: e.target.checked })}
						/>
						<label htmlFor={`${fieldId}-expired`} className="form-check-label">
							Only licensees whose license has run out
						</label>
					</div>
					<button
						type="submit"
						className="btn btn-secondary btn-sm"
						disabled={search?.loading}
					>
						{search?.loading ? (
							<>
								<span
									className="spinner-border spinner-border-sm align-middle me-2"
									aria-hidden="true"
								/>
								Searching
							</>
						) : (
							<>
								<i
									className="fa-solid fa-magnifying-glass align-middle me-2"
									aria-hidden="true"
								/>
								Search
							</>
						)}
					</button>
					{search && (
						<button
							type="button"
							className="btn btn-outline-secondary btn-sm ms-2"
							onClick={clear}
						>
							Clear
						</button>
					)}
				</form>
				<div role="status" aria-live="polite" className="small mt-3">
					{search?.loading && "Searching the licensee list..."}
					{search && !search.loading && !search.message && (
						<>
							{search.countAll === 0
								? `Nothing in the imported list matched ${describeCriteria(
										search.criteria,
									)}.`
								: `${count(search.countAll)} ${
										search.countAll === 1 ? "licensee" : "licensees"
									} matched ${describeCriteria(search.criteria)}${
										search.countAll > rows.length
											? `, showing ${count(first)} to ${count(
													first + rows.length - 1,
												)}`
											: ""
									}.`}
						</>
					)}
				</div>
				{search?.message && (
					<div
						className={`alert ${
							search.notImported ? "alert-secondary" : "alert-warning"
						} py-2 px-3 mt-2 mb-0`}
					>
						{search.notImported
							? "Nothing has been imported yet, so there is no list to search. Import a monthly list below first."
							: search.message}
					</div>
				)}
				{search &&
					!search.loading &&
					!search.message &&
					search.countAll === 0 && (
						<div className="alert alert-secondary py-2 px-3 mt-2 mb-0">
							The list only carries the month that was imported and ATF leaves
							some licensees out of it, so confirm a missing dealer on&nbsp;
							<a href={EZ_CHECK} target="_blank" rel="noreferrer noopener">
								ATF eZ Check
							</a>
							&nbsp;before you act on this.
						</div>
					)}
				{rows.length > 0 && (
					<>
						<div className="table-responsive mt-2">
							<table className="table table-sm align-middle mb-0">
								<caption className="visually-hidden">
									Licensees matching {describeCriteria(search.criteria)}
								</caption>
								<thead>
									<tr>
										<th scope="col">Licensee</th>
										<th scope="col">License</th>
										<th scope="col">Type</th>
										<th scope="col">Premise</th>
										<th scope="col">Expires</th>
									</tr>
								</thead>
								<tbody>
									{rows.map((row) => (
										<tr key={row.id}>
											<td>
												<span className="fw-semibold">
													{row.businessName || row.licenseName || "Unnamed"}
												</span>
												{row.businessName &&
													row.licenseName &&
													row.licenseName !== row.businessName && (
														<small className="d-block">{row.licenseName}</small>
													)}
											</td>
											<td>
												<code>{row.number}</code>
												{row.renewed && (
													<small className="d-block text-info">
														Renewed since the number you searched
													</small>
												)}
											</td>
											<td>
												<span className="badge text-bg-secondary">
													{row.licenseType}
												</span>
												<small
													className="d-block text-truncate"
													style={{ maxWidth: "24ch" }}
												>
													{FFL_LICENSE_TYPES[row.licenseType] || "Unknown type"}
												</small>
											</td>
											<td>{row.address || "-"}</td>
											<td>
												{row.expirationDate || "-"}
												{row.expired && (
													<span className="badge text-bg-warning ms-2">
														Expired
													</span>
												)}
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
						{search.totalPages > 1 && (
							<div className="d-flex justify-content-end mt-3">
								<Pagination
									page={search.page}
									totalPages={search.totalPages}
									onPage={(next) => run(search.criteria, next)}
									label="Licensee search pages"
									disabled={search.loading}
								/>
							</div>
						)}
					</>
				)}
			</div>
		</div>
	);
};

export default FflSearch;
