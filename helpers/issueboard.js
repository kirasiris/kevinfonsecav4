export const ISSUES_PER_PAGE = 10;
export const ISSUE_SORT = "orderingNumber,_id";
export const ISSUE_COLUMNS = [
	{
		id: "to-do",
		label: "To do",
		description: "This item hasn't been started",
		color: "#1a7f37",
	},
	{
		id: "in-progress",
		label: "In progress",
		description: "This is actively being worked on",
		color: "#9a6700",
	},
	{
		id: "done",
		label: "Done",
		description: "This has been completed",
		color: "#8250df",
	},
	{
		id: "frozen",
		label: "Frozen",
		description: "Paused until something unblocks it",
		color: "#0969da",
	},
	{
		id: "improvements",
		label: "Improvements",
		description: "Follow-up ideas for finished work",
		color: "#bc4c00",
	},
];

export const ISSUE_VIEWS = [
	{ id: "published", label: "Published", icon: "fa-solid fa-table-columns" },
	{ id: "draft", label: "Drafts", icon: "fa-solid fa-pen-ruler" },
	{ id: "trash", label: "Trash", icon: "fa-solid fa-trash-can" },
];

export const viewOf = (value) =>
	ISSUE_VIEWS.some((view) => view.id === value) ? value : ISSUE_VIEWS[0].id;

export const ISSUE_STATUSES = [
	{ id: "published", label: "Published" },
	{ id: "draft", label: "Draft" },
	{ id: "trash", label: "Trash" },
];

export const ISSUE_TYPES = [
	{ id: "task", label: "Task", icon: "fa-regular fa-circle-dot" },
	{ id: "bug", label: "Bug", icon: "fa-solid fa-bug" },
	{ id: "feature", label: "Feature", icon: "fa-regular fa-lightbulb" },
];

export const ISSUE_PRIORITIES = [
	{
		id: "urgent",
		label: "Urgent",
		icon: "fa-solid fa-angles-up",
		className: "text-danger",
	},
	{
		id: "high",
		label: "High",
		icon: "fa-solid fa-angle-up",
		className: "text-warning-emphasis",
	},
	{
		id: "medium",
		label: "Medium",
		icon: "fa-solid fa-equals",
		className: "text-body-secondary",
	},
	{
		id: "low",
		label: "Low",
		icon: "fa-solid fa-angle-down",
		className: "text-body-secondary",
	},
];

export const ISSUE_SIZES = [
	{ id: "x-large", label: "XL" },
	{ id: "large", label: "L" },
	{ id: "medium", label: "M" },
	{ id: "small", label: "S" },
	{ id: "tiny", label: "XS" },
];

// GitHub's default label colours.
export const ISSUE_LABELS = [
	{ id: "bug", label: "bug", color: "#d73a4a" },
	{ id: "duplicate", label: "duplicate", color: "#cfd3d7" },
	{ id: "enhancement", label: "enhancement", color: "#a2eeef" },
	{ id: "help", label: "help wanted", color: "#008672" },
	{ id: "invalid", label: "invalid", color: "#e4e669" },
	{ id: "question", label: "question", color: "#d876e3" },
	{ id: "wontfix", label: "wontfix", color: "#ffffff" },
	{ id: "documentation", label: "documentation", color: "#0075ca" },
	{ id: "good-first-issue", label: "good first issue", color: "#7057ff" },
];

export const metaOf = (list, id) =>
	list.find((entry) => entry.id === id) || { id, label: id || "None" };

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const issueColumnQuery = ({
	backlogId,
	column,
	view,
	keyword = "",
	skip = 0,
	limit = ISSUES_PER_PAGE,
}) => {
	const params = new URLSearchParams({
		resourceId: backlogId,
		backlogStatus: column,
		status: view,
		sort: ISSUE_SORT,
		skip: String(skip),
		limit: String(limit),
		decrypt: "true",
	});
	const literal = keyword.trim();
	if (literal) params.set("keyword", escapeRegex(literal));
	return `?${params}`;
};

export const ISSUE_DEFAULT_TEXT = "No description";

export const USERS_PER_PAGE = 100;

export const userDirectoryQuery = (page = 1) =>
	`?${new URLSearchParams({
		select: "name,username,files",
		sort: "username",
		page: String(page),
		limit: String(USERS_PER_PAGE),
	})}`;

export const assigneeIdsOf = (issue) =>
	(Array.isArray(issue?.assignees) ? issue.assignees : [])
		.map((entry) => (typeof entry === "string" ? entry : entry?._id))
		.filter(Boolean);

export const issueByKey = (columns, key) => {
	for (const column of Object.values(columns)) {
		const issue = column.items.find((t) => t.__key === key);
		if (issue) return issue;
	}
	return null;
};

export const emptyColumn = (overrides = {}) => ({
	items: [],
	total: null,
	hasMore: true,
	status: "idle",
	error: "",
	...overrides,
});

export const liveItems = (column) =>
	column.items.filter((issue) => !issue.__leaving);

export const columnOfIssue = (columns, key) =>
	Object.keys(columns).find((id) =>
		columns[id].items.some((issue) => issue.__key === key),
	);

export const boardKeys = (columns) =>
	new Set(
		Object.values(columns).flatMap((column) =>
			column.items.map((issue) => issue.__key),
		),
	);

const numberOf = (issue) => Number(issue?.orderingNumber) || 0;

const shiftTotal = (column, delta) =>
	column.total == null ? null : Math.max(0, column.total + delta);

export const mergePage = (column, data, countAll, keys, limit) => {
	const page = Array.isArray(data) ? data : [];
	const seen = new Set(keys);
	const fresh = [];
	for (const issue of page) {
		if (issue?._id && !seen.has(issue._id)) {
			seen.add(issue._id);
			fresh.push({ ...issue, __key: issue._id });
		}
	}
	const items = [...column.items, ...fresh];
	const loaded = items.filter((issue) => !issue.__leaving).length;
	const total = Number(countAll);
	const known = countAll != null && Number.isFinite(total);
	return {
		...column,
		items,
		total: known ? Math.max(total, loaded) : loaded,
		hasMore:
			fresh.length > 0 && page.length >= limit && (!known || loaded < total),
		status: "idle",
		error: "",
	};
};

export const topNumber = (column) => {
	const live = liveItems(column);
	if (live.length) return Math.min(...live.map(numberOf)) - 1;
	return column.hasMore ? null : 1;
};

export const planMove = (columns, key, toColumn, toIndex) => {
	const from = columnOfIssue(columns, key);
	const target = columns[toColumn];
	if (!from || !target) return null;
	const source = columns[from];
	const fromIndex = source.items.findIndex((issue) => issue.__key === key);
	const issue = source.items[fromIndex];
	const sameColumn = from === toColumn;
	const others = target.items.filter((t) => t.__key !== key);
	const index = Math.max(0, Math.min(toIndex, others.length));
	if (sameColumn && index === fromIndex) return null;

	const placed = [...others.slice(0, index), issue, ...others.slice(index)];
	const live = placed.filter((t) => !t.__leaving);
	const lastLoaded = target.items.length
		? Math.max(...target.items.map(numberOf))
		: 0;
	const end = target.hasMore ? lastLoaded - 1 : live.length;
	const numbers = new Map(
		live.map((t, i) => [t.__key, end - (live.length - 1 - i)]),
	);

	const previous = {};
	const order = [];
	const items = placed.map((t) => {
		if (!numbers.has(t.__key)) return t;
		const isMoved = t.__key === key;
		const orderingNumber = numbers.get(t.__key);
		if (!isMoved && orderingNumber === numberOf(t)) return t;
		previous[t.__key] = t.orderingNumber;
		if (isMoved && !sameColumn) {
			order.push({ _id: t._id, orderingNumber, backlogStatus: toColumn });
			return { ...t, orderingNumber, backlogStatus: toColumn };
		}
		order.push({ _id: t._id, orderingNumber });
		return { ...t, orderingNumber };
	});
	if (!order.length) return null;

	const next = {
		...columns,
		[toColumn]: {
			...target,
			items,
			total: sameColumn ? target.total : shiftTotal(target, 1),
		},
	};
	if (!sameColumn) {
		next[from] = {
			...source,
			items: source.items.filter((t) => t.__key !== key),
			total: shiftTotal(source, -1),
		};
	}
	return {
		columns: next,
		order,
		undo: {
			key,
			from,
			fromIndex,
			to: toColumn,
			previous,
			backlogStatus: issue.backlogStatus,
		},
	};
};

export const revertMove = (columns, undo) => {
	const { key, from, fromIndex, to, previous, backlogStatus } = undo;
	const restore = (t) =>
		t.__key in previous ? { ...t, orderingNumber: previous[t.__key] } : t;
	const next = {
		...columns,
		[to]: { ...columns[to], items: columns[to].items.map(restore) },
	};
	const holder = columnOfIssue(next, key);
	if (!holder) return next;

	const issue = {
		...next[holder].items.find((t) => t.__key === key),
		backlogStatus,
	};
	const without = next[holder].items.filter((t) => t.__key !== key);
	const target = holder === from ? without : [...next[from].items];
	target.splice(Math.min(fromIndex, target.length), 0, issue);
	if (holder === from) {
		next[from] = { ...next[from], items: target };
		return next;
	}
	next[holder] = {
		...next[holder],
		items: without,
		total: shiftTotal(next[holder], -1),
	};
	next[from] = {
		...next[from],
		items: target,
		total: shiftTotal(next[from], 1),
	};
	return next;
};
