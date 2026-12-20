"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import Single from "./issuesingle";
import IssueColumn from "./issuecolumn";
import IssueEditModal from "./issueeditmodal";
import IssueReadModal from "./issuereadmodal";
import { useUserDirectory } from "./issueassignees";
import { actionMessage } from "@/components/global/actionfeedback";
import { useIsMounted } from "@/components/global/filemanagerui";
import {
	SEARCH_DELAY_MS,
	forceQuery,
	isEmptyPage,
	isFailure,
	safeFetch,
} from "@/helpers/filemanagerhelpers";
import {
	ISSUES_PER_PAGE,
	ISSUE_COLUMNS,
	ISSUE_DEFAULT_TEXT,
	ISSUE_VIEWS,
	assigneeIdsOf,
	boardKeys,
	columnOfIssue,
	emptyColumn,
	issueByKey,
	liveItems,
	mergePage,
	planMove,
	revertMove,
	issueColumnQuery,
	topNumber,
	viewOf,
} from "@/helpers/issueboard";
import { useResolved } from "@/helpers/useresolved";
import { BOARD_STYLE } from "./skeletons";

const isPending = (value) => typeof value?.then === "function";

const OTHER_COLUMNS = Object.fromEntries(
	ISSUE_COLUMNS.map(({ id }) => [
		id,
		ISSUE_COLUMNS.filter((column) => column.id !== id),
	]),
);

const STATUS_AFTER = { draft: "draft", publish: "published", trash: "trash" };
const STATUS_TEXT = {
	published: "published",
	draft: "a draft",
	trash: "in the trash",
};

const columnLabel = (id) =>
	ISSUE_COLUMNS.find((column) => column.id === id)?.label || id;

const keywordOf = (value) => (typeof value === "string" ? value.trim() : "");

const applyPage = (column, res, keys) => {
	if (isEmptyPage(res)) {
		return {
			...column,
			hasMore: false,
			status: "idle",
			error: "",
			total: liveItems(column).length,
		};
	}
	if (isFailure(res)) {
		return {
			...column,
			status: "error",
			error: res?.message || "Could not load these issues.",
		};
	}
	return mergePage(column, res.data, res.countAll, keys, ISSUES_PER_PAGE);
};

const seedColumns = (objects) => {
	const columns = {};
	for (const { id } of ISSUE_COLUMNS) {
		const res = objects?.[id];
		if (res === undefined) columns[id] = emptyColumn();
		else if (isPending(res)) columns[id] = emptyColumn({ status: "loading" });
		else columns[id] = applyPage(emptyColumn(), res, boardKeys(columns));
	}
	return columns;
};

const resetColumns = () =>
	Object.fromEntries(ISSUE_COLUMNS.map(({ id }) => [id, emptyColumn()]));

const syncUrl = ({ view, keyword }) => {
	const params = new URLSearchParams(window.location.search);
	if (view === ISSUE_VIEWS[0].id) params.delete("status");
	else params.set("status", view);
	if (keyword) params.set("keyword", keyword);
	else params.delete("keyword");
	const search = params.toString();
	window.history.replaceState(
		null,
		"",
		`${window.location.pathname}${search ? `?${search}` : ""}`,
	);
};

const IssuesManager = ({
	object = {},
	objects = {},
	users,
	searchParams = {},
}) => {
	const isMountedRef = useIsMounted();
	const backlogId = object?._id;
	const directory = useUserDirectory(useResolved(users));

	const columnsRef = useRef(null);
	if (columnsRef.current === null) columnsRef.current = seedColumns(objects);
	const [columns, setColumns] = useState(columnsRef.current);

	const commit = useCallback((update) => {
		columnsRef.current = update(columnsRef.current);
		setColumns(columnsRef.current);
	}, []);

	const updateColumn = useCallback(
		(id, update) =>
			commit((current) => ({ ...current, [id]: update(current[id]) })),
		[commit],
	);

	const [announcement, setAnnouncement] = useState("");

	const savingRef = useRef(false);
	const [saving, setSaving] = useState(false);
	const creatingRef = useRef(0);
	const [creating, setCreating] = useState(0);
	const busyRef = useRef(new Map());
	const [busy, setBusy] = useState({});

	const setIssueBusy = useCallback((key, action) => {
		if (action) busyRef.current.set(key, action);
		else busyRef.current.delete(key);
		setBusy(Object.fromEntries(busyRef.current));
	}, []);

	const [filter, setFilter] = useState(() => ({
		view: viewOf(searchParams.status),
		keyword: keywordOf(searchParams.keyword),
	}));
	const filterRef = useRef(filter);
	const [keyword, setKeyword] = useState(filter.keyword);

	const generationRef = useRef(0);

	const applyFilter = useCallback(
		(next) => {
			filterRef.current = next;
			generationRef.current += 1;
			setFilter(next);
			commit(resetColumns);
			syncUrl(next);
		},
		[commit],
	);

	useEffect(() => {
		const trimmed = keyword.trim();
		if (trimmed === filterRef.current.keyword) return;
		const timer = setTimeout(
			() => applyFilter({ ...filterRef.current, keyword: trimmed }),
			SEARCH_DELAY_MS,
		);
		return () => clearTimeout(timer);
	}, [keyword, applyFilter]);

	const changeView = (view) => {
		if (view !== filterRef.current.view) {
			applyFilter({ view, keyword: keyword.trim() });
		}
	};

	const loadColumn = useCallback(
		async (id) => {
			const column = columnsRef.current[id];
			if (!column?.hasMore || column.status === "loading" || savingRef.current)
				return;
			const generation = generationRef.current;
			const { view, keyword: literal } = filterRef.current;

			const skip = liveItems(column).length;
			updateColumn(id, (current) => ({
				...current,
				status: "loading",
				error: "",
			}));
			const res = await safeFetch(
				`/global/issues${issueColumnQuery({ backlogId, column: id, view, keyword: literal, skip })}`,
				"GET",
				"no-cache",
			);
			if (!isMountedRef.current || generation !== generationRef.current) return;
			commit((current) => ({
				...current,
				[id]: applyPage(current[id], res, boardKeys(current)),
			}));
		},
		[backlogId, commit, isMountedRef, updateColumn],
	);

	useEffect(() => {
		const generation = generationRef.current;
		let active = true;
		for (const { id } of ISSUE_COLUMNS) {
			const pending = objects?.[id];
			if (!isPending(pending)) continue;
			Promise.resolve(pending)
				.catch((error) => ({
					success: false,
					message: error?.message || "Could not load these issues.",
				}))
				.then((res) => {
					if (!active || generation !== generationRef.current) return;
					commit((current) => {
						const column = current[id];
						if (column.status !== "loading" || column.items.length > 0)
							return current;
						return {
							...current,
							[id]: applyPage(emptyColumn(), res, boardKeys(current)),
						};
					});
				});
		}
		return () => {
			active = false;
		};
	}, [objects, commit]);

	const retryColumn = useCallback(
		(id) => {
			updateColumn(id, (current) =>
				current.status === "error"
					? { ...current, status: "idle", error: "" }
					: current,
			);
			loadColumn(id);
		},
		[loadColumn, updateColumn],
	);

	const markLeaving = useCallback(
		(key) => {
			const id = columnOfIssue(columnsRef.current, key);
			if (!id) return;
			updateColumn(id, (current) => {
				const issue = current.items.find((t) => t.__key === key);
				if (!issue || issue.__leaving) return current;
				return {
					...current,
					total: current.total == null ? null : Math.max(0, current.total - 1),
					items: current.items.map((t) =>
						t.__key === key ? { ...t, __leaving: true, __entering: false } : t,
					),
				};
			});
		},
		[updateColumn],
	);

	const removeIssue = useCallback(
		(key) => {
			const id = columnOfIssue(columnsRef.current, key);
			if (!id) return;
			updateColumn(id, (current) => ({
				...current,
				items: current.items.filter((t) => t.__key !== key),
			}));
		},
		[updateColumn],
	);

	const finishEntering = useCallback(
		(key) => {
			const id = columnOfIssue(columnsRef.current, key);
			if (!id) return;
			updateColumn(id, (current) => ({
				...current,
				items: current.items.map((t) =>
					t.__key === key ? { ...t, __entering: false } : t,
				),
			}));
		},
		[updateColumn],
	);

	const patchIssue = useCallback(
		(key, patch) => {
			const id = columnOfIssue(columnsRef.current, key);
			if (!id) return;
			updateColumn(id, (current) => ({
				...current,
				items: current.items.map((t) => {
					if (t.__key !== key) return t;
					const changes = typeof patch === "function" ? patch(t) : patch;
					return changes ? { ...t, ...changes } : t;
				}),
			}));
		},
		[updateColumn],
	);

	const composeBlockedReason = (id) => {
		if (filter.keyword) return "Clear the search to add issues.";
		if (saving) return "Saving the last move...";
		const column = columns[id];
		if (topNumber(column) !== null) return "";
		return column.status === "error"
			? "This column didn't load. Retry it first."
			: "Wait for this column to load.";
	};

	const createIssue = useCallback(
		async (id, fields) => {
			const orderingNumber = topNumber(columnsRef.current[id]);
			if (
				savingRef.current ||
				filterRef.current.keyword ||
				orderingNumber === null
			) {
				return {
					status: "error",
					message: "This column can't take new issues right now.",
				};
			}
			const generation = generationRef.current;
			creatingRef.current += 1;
			setCreating(creatingRef.current);
			const res = await safeFetch("/noadmin/issues", "POST", "no-cache", {
				resourceId: backlogId,
				onModel: "Backlog",
				title: fields.title,
				text: ISSUE_DEFAULT_TEXT,
				status: filterRef.current.view === "draft" ? "draft" : "published",
				commented: false,
				backlogStatus: id,
				issueType: fields.issueType,
				priority: fields.priority,
				size: fields.size,
				labels: fields.labels,
				orderingNumber,
			});
			creatingRef.current -= 1;
			if (!isMountedRef.current) return res;
			setCreating(creatingRef.current);
			if (isFailure(res)) return res;
			const issue = res?.data;
			if (issue?._id && generation === generationRef.current) {
				commit((current) =>
					columnOfIssue(current, issue._id)
						? current
						: {
								...current,
								[id]: {
									...current[id],
									items: [
										{
											...issue,
											text: ISSUE_DEFAULT_TEXT,
											__key: issue._id,
											__entering: true,
										},
										...current[id].items,
									],
									total:
										current[id].total == null ? null : current[id].total + 1,
								},
							},
				);
			}
			toast.success(`"${fields.title}" was added to ${columnLabel(id)}.`);
			setAnnouncement(`Added "${fields.title}" to ${columnLabel(id)}.`);
			return res;
		},
		[backlogId, commit, isMountedRef],
	);

	const changeStatus = useCallback(
		async (issue, action) => {
			const key = issue.__key;
			if (busyRef.current.has(key) || savingRef.current) return;
			setIssueBusy(key, action);
			const res = await safeFetch(
				`/noadmin/issues/${issue._id}/${action}it`,
				"PUT",
				"no-cache",
				{},
			);
			setIssueBusy(key, null);
			if (!isMountedRef.current) return;
			const title = issue.title || "The issue";
			if (isFailure(res)) {
				toast.error(actionMessage(res, `Could not update "${title}".`));
				return;
			}
			const status = res?.data?.status || STATUS_AFTER[action];
			toast.success(`"${title}" is now ${STATUS_TEXT[status] || status}.`);
			if (status !== filterRef.current.view) markLeaving(key);
		},
		[isMountedRef, markLeaving, setIssueBusy],
	);

	const deleteIssue = useCallback(
		async (issue, options) => {
			const key = issue.__key;
			if (busyRef.current.has(key) || savingRef.current) {
				return {
					status: "error",
					message: "Wait for the current change to finish.",
				};
			}
			setIssueBusy(key, "delete");
			const res = await safeFetch(
				`/noadmin/issues/${issue._id}/permanently${forceQuery(options)}`,
				"DELETE",
				"no-cache",
			);
			setIssueBusy(key, null);
			if (!isFailure(res)) {
				toast.success(`"${issue.title || "The issue"}" was deleted.`);
			}
			return res;
		},
		[setIssueBusy],
	);

	const saveIssue = useCallback(
		async (issue, fields, mentions) => {
			const key = issue.__key;
			if (busyRef.current.has(key) || savingRef.current) {
				return {
					status: "error",
					message: "Wait for the current change to finish.",
				};
			}
			setIssueBusy(key, "update");
			const res = await safeFetch(
				`/noadmin/issues/${issue._id}`,
				"PUT",
				"no-cache",
				{
					resourceId: issue.resourceId || backlogId,
					onModel: issue.onModel || "Backlog",
					...fields,
					...(mentions === undefined ? {} : { mentions }),
				},
			);
			setIssueBusy(key, null);
			if (!isMountedRef.current || isFailure(res)) return res;
			patchIssue(key, {
				...fields,
				slug: res?.data?.slug ?? issue.slug,
				updatedAt: res?.data?.updatedAt ?? issue.updatedAt,
			});
			toast.success(`"${fields.title}" was updated.`);
			setAnnouncement(`Updated "${fields.title}".`);
			return res;
		},
		[backlogId, isMountedRef, patchIssue, setIssueBusy],
	);

	const assignIssue = useCallback(
		async (issue, userId, assign) => {
			const res = assign
				? await safeFetch(
						`/noadmin/issues/${issue._id}/assignees`,
						"PUT",
						"no-cache",
						{ assignee: userId },
					)
				: await safeFetch(
						`/noadmin/issues/${issue._id}/assignees/${userId}`,
						"DELETE",
						"no-cache",
					);
			if (!isMountedRef.current || isFailure(res)) return res;
			patchIssue(issue.__key, (current) => {
				const ids = assigneeIdsOf(current);
				if (assign) {
					return ids.includes(userId) ? null : { assignees: [...ids, userId] };
				}
				return ids.includes(userId)
					? { assignees: ids.filter((id) => id !== userId) }
					: null;
			});
			return res;
		},
		[isMountedRef, patchIssue],
	);

	/* ---------------------------------- Moves ------------------------------- */

	const [focusKey, setFocusKey] = useState(null);
	const clearFocusKey = useCallback(() => setFocusKey(null), []);

	const [editing, setEditing] = useState(null);

	const openEditor = useCallback((key) => {
		const issue = issueByKey(columnsRef.current, key);
		if (!issue || issue.__leaving) return;
		setEditing({ key, issue, open: true });
	}, []);

	const closeEditor = useCallback(
		() =>
			setEditing((current) =>
				current ? { ...current, open: false } : current,
			),
		[],
	);

	const handleEditorExited = () => {
		const key = editing?.key;
		setEditing(null);
		const issue = key ? issueByKey(columnsRef.current, key) : null;
		if (!issue || issue.__leaving) return;
		if (issue.status && issue.status !== filterRef.current.view) {
			markLeaving(key);
		} else {
			setFocusKey(key);
		}
	};

	const editingIssue = editing
		? issueByKey(columns, editing.key) || editing.issue
		: null;

	const [viewing, setViewing] = useState(null);

	const openViewer = useCallback((key) => {
		const issue = issueByKey(columnsRef.current, key);
		if (!issue || issue.__leaving) return;
		setViewing({ key, issue, open: true });
	}, []);

	const closeViewer = useCallback(
		() =>
			setViewing((current) =>
				current ? { ...current, open: false } : current,
			),
		[],
	);

	const handleViewerExited = () => {
		const key = viewing?.key;
		setViewing(null);
		const issue = key ? issueByKey(columnsRef.current, key) : null;
		if (issue && !issue.__leaving) setFocusKey(key);
	};

	const viewingIssue = viewing
		? issueByKey(columns, viewing.key) || viewing.issue
		: null;

	const moveIssue = useCallback(
		async (key, toColumn, toIndex, { focus = false } = {}) => {
			if (
				savingRef.current ||
				creatingRef.current > 0 ||
				busyRef.current.has(key) ||
				filterRef.current.keyword
			)
				return;
			const current = columnsRef.current;
			const from = columnOfIssue(current, key);
			const target = current[toColumn];
			if (!from || !target) return;
			if (
				current[from].status === "loading" ||
				target.status === "loading" ||
				(target.hasMore && target.items.length === 0)
			) {
				setAnnouncement(
					`${columnLabel(toColumn)} is still loading. Try again in a moment.`,
				);
				return;
			}
			const plan = planMove(current, key, toColumn, toIndex);
			if (!plan) return;
			const title =
				current[from].items.find((t) => t.__key === key)?.title || "The issue";
			const generation = generationRef.current;

			savingRef.current = true;
			setSaving(true);
			commit(() => plan.columns);
			if (focus) setFocusKey(key);
			const res = await safeFetch(
				`/noadmin/issues/${backlogId}/updateorder`,
				"PUT",
				"no-cache",
				{ order: plan.order },
			);
			savingRef.current = false;
			if (!isMountedRef.current) return;
			setSaving(false);
			if (!isFailure(res)) {
				setAnnouncement(`Moved "${title}" to ${columnLabel(toColumn)}.`);
				return;
			}
			if (generation === generationRef.current) {
				commit((latest) => revertMove(latest, plan.undo));
				if (focus) setFocusKey(key);
			}
			toast.error(actionMessage(res, `Could not move "${title}".`));
			setAnnouncement(`Could not move "${title}". It is back where it was.`);
		},
		[backlogId, commit, isMountedRef],
	);

	const moveBy = useCallback(
		(key, delta) => {
			const id = columnOfIssue(columnsRef.current, key);
			if (!id) return;
			const index = columnsRef.current[id].items.findIndex(
				(t) => t.__key === key,
			);
			moveIssue(key, id, index + delta, { focus: true });
		},
		[moveIssue],
	);

	const moveTo = useCallback(
		(key, toColumn) => moveIssue(key, toColumn, 0, { focus: true }),
		[moveIssue],
	);

	const [dragKey, setDragKey] = useState(null);
	const [dropTarget, setDropTarget] = useState(null);

	const handleDragStart = useCallback((e, key) => {
		e.dataTransfer.effectAllowed = "move";
		e.dataTransfer.setData("text/plain", key);
		setDragKey(key);
	}, []);

	const handleDragEnd = useCallback(() => {
		setDragKey(null);
		setDropTarget(null);
	}, []);

	const handleDragOverIndex = useCallback(
		(column, index) => setDropTarget({ column, index }),
		[],
	);

	const handleDragLeaveColumn = useCallback(
		(column) =>
			setDropTarget((current) => (current?.column === column ? null : current)),
		[],
	);

	const handleDropAt = useCallback(
		(column, index) => {
			const key = dragKey;
			setDragKey(null);
			setDropTarget(null);
			if (key) moveIssue(key, column, index);
		},
		[dragKey, moveIssue],
	);

	/* --------------------------------- Render ------------------------------- */

	const movesLocked = saving || creating > 0 || Boolean(filter.keyword);
	const hint = filter.keyword
		? "Clear the search to move or add issues."
		: saving
			? "Saving the new order..."
			: "Drag cards between columns, or use a card's menu to move it.";

	const canDropIn = (id) => {
		const column = columns[id];
		return (
			Boolean(dragKey) &&
			!movesLocked &&
			column.status !== "loading" &&
			!(column.hasMore && column.items.length === 0)
		);
	};

	return (
		<div className="card rounded-0 mb-1">
			<div className="card-header d-flex flex-wrap align-items-center gap-2">
				<div
					className="btn-group btn-group-sm"
					role="group"
					aria-label="Show issues by status"
				>
					{ISSUE_VIEWS.map((option) => {
						const active = option.id === filter.view;
						return (
							<button
								key={option.id}
								type="button"
								className={`btn ${active ? "active" : "btn-link"} btn-sm`}
								aria-pressed={active}
								onClick={() => changeView(option.id)}
							>
								<i aria-hidden className={`${option.icon} me-1`} />
								{option.label}
							</button>
						);
					})}
				</div>
				<form
					role="search"
					className="flex-grow-1 ms-auto"
					style={{ maxWidth: "20rem" }}
					onSubmit={(e) => e.preventDefault()}
				>
					<label htmlFor="issue-board-search" className="visually-hidden">
						Filter issues by title
					</label>
					<input
						id="issue-board-search"
						type="search"
						className="form-control form-control-sm"
						placeholder="Filter by title"
						value={keyword}
						onChange={(e) => setKeyword(e.target.value)}
					/>
				</form>
			</div>
			<div className="card-body p-2">
				<p className="small mb-2">{hint}</p>
				<div className="d-flex gap-2 overflow-x-auto pb-1" style={BOARD_STYLE}>
					{ISSUE_COLUMNS.map((column) => {
						const state = columns[column.id];
						return (
							<IssueColumn
								key={column.id}
								column={column}
								state={state}
								view={filter.view}
								paused={saving}
								draggingKey={dragKey}
								canDrop={canDropIn(column.id)}
								dropIndex={
									dropTarget?.column === column.id ? dropTarget.index : null
								}
								canCompose={filter.view !== "trash"}
								composeBlockedReason={composeBlockedReason(column.id)}
								onCreate={createIssue}
								onLoadMore={loadColumn}
								onRetry={retryColumn}
								onDragOverIndex={handleDragOverIndex}
								onDragLeaveColumn={handleDragLeaveColumn}
								onDropAt={handleDropAt}
								renderIssue={(issue, index, drop) => (
									<Single
										key={issue.__key}
										issue={issue}
										view={filter.view}
										directory={directory.byId}
										otherColumns={OTHER_COLUMNS[column.id]}
										canMoveUp={index > 0}
										canMoveDown={index < state.items.length - 1}
										moveDisabled={movesLocked || Boolean(busy[issue.__key])}
										actionsDisabled={saving}
										busyAction={busy[issue.__key] || null}
										draggable={
											!movesLocked && !busy[issue.__key] && !issue.__leaving
										}
										dragging={dragKey === issue.__key}
										dropBefore={drop.dropBefore}
										dropAfter={drop.dropAfter}
										focus={focusKey === issue.__key}
										onFocused={clearFocusKey}
										onDragStart={handleDragStart}
										onDragEnd={handleDragEnd}
										onMove={moveTo}
										onMoveBy={moveBy}
										onView={openViewer}
										onEdit={openEditor}
										onStatus={changeStatus}
										onDelete={deleteIssue}
										onDeleted={markLeaving}
										onLeft={removeIssue}
										onEntered={finishEntering}
									/>
								)}
							/>
						);
					})}
				</div>
				<p className="visually-hidden" aria-live="polite" aria-atomic="true">
					{announcement}
				</p>
			</div>
			<IssueReadModal
				issue={viewingIssue}
				show={Boolean(viewing?.open)}
				directory={directory}
				onHide={closeViewer}
				onExited={handleViewerExited}
			/>
			<IssueEditModal
				issue={editingIssue}
				show={Boolean(editing?.open)}
				directory={directory}
				onHide={closeEditor}
				onExited={handleEditorExited}
				onSave={saveIssue}
				onAssign={assignIssue}
			/>
		</div>
	);
};

export default IssuesManager;
