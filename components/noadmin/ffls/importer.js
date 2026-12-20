"use client";
import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { isFailure, safeFetch } from "@/helpers/filemanagerhelpers";
import { useIsMounted } from "@/components/global/filemanagerui";
import UseProgress from "@/components/global/useprogress";
import {
	FFL_CHUNK_BYTES,
	FULL_LIST_MINIMUM,
	buildFflChunks,
	currentListMonth,
	decodeFflBytes,
	describeWrongFile,
	encodeFflChunk,
	isListMonth,
	listMonthFromFileName,
} from "@/helpers/ffllist";

// ATF blocks scripted downloads, so the list is downloaded in a browser and
// handed to this page. Everything else matches scripts/importFflList.js: the
// file goes up in chunks, every row is upserted on its license key so a chunk
// can be replayed, and the licensees missing from the month are pruned last.
const IMPORT_ENDPOINT = "/noadmin/ffls/import";
const PRUNE_ENDPOINT = "/noadmin/ffls/prune";
const ATF_DOWNLOAD =
	"https://www.atf.gov/firearms/listing-federal-firearms-licensees";

const ATTEMPTS = 3;
const RUNNING = new Set(["reading", "importing", "pruning"]);

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const count = (value) => Number(value || 0).toLocaleString("en-US");

const FflImporter = () => {
	const router = useRouter();
	const isMountedRef = useIsMounted();
	const fieldId = useId();
	const fileRef = useRef(null);
	const stoppedRef = useRef(false);
	const runningRef = useRef(false);

	const [month, setMonth] = useState("");
	const [chunkBytes, setChunkBytes] = useState(FFL_CHUNK_BYTES);
	const [prune, setPrune] = useState(true);
	const [forcePrune, setForcePrune] = useState(false);
	const [dryRun, setDryRun] = useState(false);
	const [run, setRun] = useState(null);

	const running = RUNNING.has(run?.phase);
	const percent =
		run?.chunks > 0 ? Math.round(((run.sent || 0) / run.chunks) * 100) : 0;

	// A reload in the middle of an import leaves the collection holding half of
	// one month and half of another, which is exactly what prune refuses later.
	useEffect(() => {
		if (!running) return undefined;
		const warn = (event) => {
			event.preventDefault();
			event.returnValue = "";
		};
		window.addEventListener("beforeunload", warn);
		return () => window.removeEventListener("beforeunload", warn);
	}, [running]);

	const patch = (changes) => {
		if (!isMountedRef.current) return;
		setRun((previous) => ({ ...(previous || {}), ...changes }));
	};

	const pickFile = (event) => {
		setRun(null);
		setMonth(listMonthFromFileName(event.target.files?.[0]?.name || "") || "");
	};

	const sendChunk = async (body) => {
		let message = "";

		for (let attempt = 1; attempt <= ATTEMPTS; attempt += 1) {
			const res = await safeFetch(IMPORT_ENDPOINT, "POST", "no-cache", body);
			if (!isFailure(res)) return { data: res?.data || {} };

			message = res?.message || "The API did not answer";
			if (stoppedRef.current || attempt === ATTEMPTS) break;
			patch({ retrying: `${message} - trying again in ${attempt * 2}s` });
			await wait(attempt * 2000);
		}

		return { error: message };
	};

	const pruneMonth = async (listMonth, force) => {
		const res = await safeFetch(PRUNE_ENDPOINT, "PUT", "no-cache", {
			listMonth,
			force,
		});

		if (isFailure(res)) {
			return {
				pruned: null,
				pruneMessage: res?.message || "The stale licensees were left in place",
				canForce: !force && /force/i.test(res?.message || ""),
			};
		}

		return {
			pruned: res?.data?.deleted || 0,
			pruneMessage: "",
			canForce: false,
		};
	};

	const pruneAnyway = async () => {
		patch({ phase: "pruning", retrying: "" });
		const result = await pruneMonth(run?.listMonth, true);
		patch({ phase: "done", ...result });
		router.refresh();
	};

	const importList = async (event) => {
		event.preventDefault();
		if (runningRef.current) return;

		const file = fileRef.current?.files?.[0];
		if (!file) {
			setRun({
				phase: "error",
				message: "Choose the list you downloaded from ATF first.",
			});
			return;
		}

		runningRef.current = true;
		stoppedRef.current = false;
		setRun({ phase: "reading", fileName: file.name, sent: 0 });

		try {
			const bytes = new Uint8Array(await file.arrayBuffer());
			const wrongFile = describeWrongFile(bytes);
			if (wrongFile) {
				patch({
					phase: "error",
					message: `Cannot import ${file.name}: ${wrongFile}.`,
				});
				return;
			}

			// Let the reading state paint before parsing 11MB blocks the thread.
			await wait(0);

			const { header, delimiter, chunks, rows } = buildFflChunks(
				decodeFflBytes(bytes),
				{ chunkBytes },
			);

			if (!header || rows === 0) {
				patch({ phase: "error", message: "That file has no rows in it." });
				return;
			}

			const listMonth =
				month.trim() || listMonthFromFileName(file.name) || currentListMonth();

			if (!isListMonth(listMonth)) {
				patch({
					phase: "error",
					message: `The month has to look like 2026-12, not "${listMonth}".`,
				});
				return;
			}

			const small = rows < FULL_LIST_MINIMUM;

			if (dryRun) {
				patch({
					phase: "done",
					dryRun: true,
					listMonth,
					rows,
					small,
					chunks: chunks.length,
					delimiter: delimiter === "\t" ? "tab" : "comma",
				});
				return;
			}

			patch({
				phase: "importing",
				listMonth,
				rows,
				small,
				chunks: chunks.length,
				delimiter: delimiter === "\t" ? "tab" : "comma",
				read: 0,
				inserted: 0,
				matched: 0,
				skipped: 0,
				errors: [],
			});

			const totals = { read: 0, inserted: 0, matched: 0, skipped: 0 };
			const problems = [];

			for (let index = 0; index < chunks.length; index += 1) {
				if (stoppedRef.current) {
					patch({
						phase: "stopped",
						message: `Stopped after ${count(totals.read)} of ${count(
							rows,
						)} rows. Everything sent so far is saved, so running the same file again finishes it.`,
					});
					return;
				}

				const answer = await sendChunk({
					listMonth,
					delimiter: delimiter === "\t" ? "tab" : delimiter,
					startRow: chunks[index].startRow,
					csvBase64: encodeFflChunk(`${header}\n${chunks[index].text}`),
				});

				if (!isMountedRef.current) return;

				if (answer.error) {
					patch({
						phase: "error",
						message: `Chunk ${index + 1} of ${chunks.length} failed: ${
							answer.error
						}`,
						retrying: "",
					});
					return;
				}

				const data = answer.data;
				totals.read += data.read || 0;
				totals.inserted += data.inserted || 0;
				totals.matched += data.matched || 0;
				totals.skipped += data.skipped || 0;
				if (Array.isArray(data.errors)) problems.push(...data.errors);

				patch({
					sent: index + 1,
					retrying: "",
					read: totals.read,
					inserted: totals.inserted,
					matched: totals.matched,
					skipped: totals.skipped,
					errors: problems.slice(0, 10),
				});
			}

			if (!prune) {
				patch({ phase: "done" });
			} else if (small && !forcePrune) {
				patch({
					phase: "done",
					pruneMessage: `Pruning was skipped: ${count(
						rows,
					)} rows is too small to be the full list.`,
					canForce: true,
				});
			} else {
				patch({ phase: "pruning" });
				patch({ phase: "done", ...(await pruneMonth(listMonth, forcePrune)) });
			}

			router.refresh();
		} catch (err) {
			patch({
				phase: "error",
				message: err?.message || "The file could not be read.",
			});
		} finally {
			runningRef.current = false;
		}
	};

	return (
		<div className="card rounded-0">
			<div className="card-header">
				<span className="btn btn-link btn-sm pe-none">
					Import a monthly list
				</span>
			</div>
			<div className="card-body">
				<form onSubmit={importList}>
					<div className="row">
						<div className="col-lg-6">
							<label htmlFor={`${fieldId}-file`} className="form-label">
								ATF licensee list
							</label>
							<input
								id={`${fieldId}-file`}
								ref={fileRef}
								type="file"
								className="form-control"
								accept=".txt,.csv,text/plain,text/csv"
								onChange={pickFile}
								disabled={running}
							/>
							<small className="d-block mb-3">
								Download&nbsp;
								<a
									href={ATF_DOWNLOAD}
									target="_blank"
									rel="noreferrer noopener"
								>
									MMYY-ffl-list_complete.txt
								</a>
								&nbsp;from ATF in this browser. ATF answers 403 to downloads the
								API makes itself, and an .xlsx has to be saved as CSV first.
							</small>
						</div>
						<div className="col-lg-3">
							<label htmlFor={`${fieldId}-month`} className="form-label">
								List month
							</label>
							<input
								id={`${fieldId}-month`}
								type="text"
								className="form-control"
								value={month}
								onChange={(e) => setMonth(e.target.value)}
								placeholder={currentListMonth()}
								disabled={running}
								autoComplete="off"
							/>
							<small className="d-block mb-3">
								Read from the file name. Everything not in this month is pruned
								at the end.
							</small>
						</div>
						<div className="col-lg-3">
							<label htmlFor={`${fieldId}-chunk`} className="form-label">
								Rows per request (bytes)
							</label>
							<input
								id={`${fieldId}-chunk`}
								type="number"
								className="form-control"
								value={chunkBytes}
								min={1000}
								step={1000}
								onChange={(e) => setChunkBytes(Number(e.target.value))}
								disabled={running}
							/>
							<small className="d-block mb-3">
								Base64 grows this by a third and the API stops at 100kb.
							</small>
						</div>
					</div>
					<div className="d-flex flex-wrap gap-4 mb-3">
						<div className="form-check form-switch mb-0">
							<input
								id={`${fieldId}-prune`}
								type="checkbox"
								role="switch"
								className="form-check-input"
								checked={prune}
								onChange={(e) => setPrune(e.target.checked)}
								disabled={running}
							/>
							<label htmlFor={`${fieldId}-prune`} className="form-check-label">
								Delete the licensees that are no longer on the list
							</label>
						</div>
						<div className="form-check form-switch mb-0">
							<input
								id={`${fieldId}-force`}
								type="checkbox"
								role="switch"
								className="form-check-input"
								checked={forcePrune}
								onChange={(e) => setForcePrune(e.target.checked)}
								disabled={running || !prune}
							/>
							<label htmlFor={`${fieldId}-force`} className="form-check-label">
								Prune even when the file is too small to be the full list
							</label>
						</div>
						<div className="form-check form-switch mb-0">
							<input
								id={`${fieldId}-dry`}
								type="checkbox"
								role="switch"
								className="form-check-input"
								checked={dryRun}
								onChange={(e) => setDryRun(e.target.checked)}
								disabled={running}
							/>
							<label htmlFor={`${fieldId}-dry`} className="form-check-label">
								Read the file and report, send nothing
							</label>
						</div>
					</div>
					<button
						type="submit"
						className="btn btn-secondary btn-sm"
						disabled={running}
					>
						{running ? (
							<>
								<span
									className="spinner-border spinner-border-sm align-middle me-2"
									aria-hidden="true"
								/>
								{run?.phase === "reading" ? "Reading the file" : null}
								{run?.phase === "importing" ? "Importing" : null}
								{run?.phase === "pruning" ? "Pruning" : null}
							</>
						) : (
							<>
								<i
									className="fa-solid fa-file-import align-middle me-2"
									aria-hidden="true"
								/>
								{dryRun ? "Read the file" : "Import the list"}
							</>
						)}
					</button>
					{running && (
						<button
							type="button"
							className="btn btn-outline-danger btn-sm ms-2"
							onClick={() => {
								stoppedRef.current = true;
								patch({ stopping: true });
							}}
							disabled={run?.stopping}
						>
							{run?.stopping ? "Stopping after this chunk" : "Stop"}
						</button>
					)}
				</form>
				<div role="status" aria-live="polite">
					{run?.phase === "importing" || run?.phase === "pruning" ? (
						<div className="mt-3">
							<UseProgress percentage={percent} />
							<div className="small">
								{run.phase === "pruning"
									? "Deleting the licensees that are no longer on the list..."
									: `${count(run.sent)} of ${count(
											run.chunks,
										)} requests - ${count(run.read)} of ${count(
											run.rows,
										)} rows`}
							</div>
							{run.retrying && (
								<div className="small text-warning">{run.retrying}</div>
							)}
						</div>
					) : null}
					{run?.phase === "reading" && (
						<div className="small mt-3">Reading {run.fileName}...</div>
					)}
					{run?.phase === "error" && (
						<div className="alert alert-danger py-2 px-3 mt-3 mb-0">
							{run.message}
							{run.read > 0 && (
								<div className="mt-1">
									{count(run.read)} rows made it in before this. Every row is
									saved on its license number, so running the same file again
									picks up where it stopped.
								</div>
							)}
						</div>
					)}
					{run?.phase === "stopped" && (
						<div className="alert alert-warning py-2 px-3 mt-3 mb-0">
							{run.message}
						</div>
					)}
					{run?.phase === "done" && (
						<div
							className={`alert ${
								run.dryRun ? "alert-secondary" : "alert-success"
							} py-2 px-3 mt-3 mb-0`}
						>
							{run.dryRun ? (
								<>
									<strong>{run.fileName}</strong> holds {count(run.rows)}{" "}
									{run.delimiter} separated rows for {run.listMonth}, and would
									go up in {count(run.chunks)} requests. Nothing was sent.
								</>
							) : (
								<>
									<strong>{count(run.inserted)}</strong> new licensees,{" "}
									{count(run.matched)} already known and {count(run.skipped)}{" "}
									skipped out of {count(run.read)} rows for {run.listMonth}.
									{run.pruned !== null && run.pruned !== undefined && (
										<> {count(run.pruned)} that are gone were deleted.</>
									)}
								</>
							)}
							{run.small && (
								<div className="mt-1">
									{count(run.rows)} rows looks like a single state or a
									truncated download rather than the whole country.
								</div>
							)}
							{run.pruneMessage && (
								<div className="mt-2">
									{run.pruneMessage}
									{run.canForce && (
										<button
											type="button"
											className="btn btn-outline-danger btn-sm ms-2"
											onClick={pruneAnyway}
										>
											Prune anyway
										</button>
									)}
								</div>
							)}
							{run.errors?.length > 0 && (
								<>
									<div className="mt-2">Rows the API could not read:</div>
									<ul className="mb-0">
										{run.errors.map((problem) => (
											<li key={`${problem.row}-${problem.reason}`}>
												row {count(problem.row)}: {problem.reason}
											</li>
										))}
									</ul>
								</>
							)}
						</div>
					)}
				</div>
			</div>
		</div>
	);
};

export default FflImporter;
