"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import {
	forceQuery,
	isEmptyPage,
	isFailure,
	positiveNumber,
	safeFetch,
} from "@/helpers/filemanagerhelpers";
import { useIsMounted } from "@/components/global/filemanagerui";
import { actionMessage } from "@/components/global/actionfeedback";
import { revalidateLayout } from "@/helpers/revalidatelayout";

const rowsOf = (objects) => (Array.isArray(objects?.data) ? objects.data : []);

const countAllOf = (objects) => positiveNumber(objects?.countAll) || 0;

const paramsOf = (searchParams) => {
	const params = new URLSearchParams();
	for (const [key, value] of Object.entries(searchParams || {})) {
		if (value !== undefined && value !== null && value !== "") {
			params.set(key, String(value));
		}
	}
	return params;
};

const hrefForPage = (searchParams, page) => {
	const params = paramsOf(searchParams);
	params.set("page", String(page));
	return `?${params.toString()}`;
};

const queryKeyOf = (searchParams) => {
	const params = paramsOf(searchParams);
	params.sort();
	return params.toString();
};

export function usePagedList({
	objects,
	searchParams = {},
	keepLoaded = false,
}) {
	const router = useRouter();
	const page = positiveNumber(searchParams.page) || 1;
	const limit = positiveNumber(searchParams.limit) || 10;
	const queryKey = queryKeyOf(searchParams);

	const [seed, setSeed] = useState(objects);
	const [seedQueryKey, setSeedQueryKey] = useState(queryKey);
	const [rows, setRows] = useState(() => rowsOf(objects));
	const [countAll, setCountAll] = useState(() => countAllOf(objects));
	const [leavingIds, setLeavingIds] = useState(() => new Set());
	const [enteringIds, setEnteringIds] = useState(() => new Set());
	const [syncRequest, setSyncRequest] = useState(0);
	const handledSyncRef = useRef(0);
	const rowsRef = useRef(rows);

	if (objects !== seed) {
		const fresh = rowsOf(objects);
		const shown = new Set(rows.map((row) => row._id));
		const freshIds = new Set(fresh.map((row) => row._id));
		const next =
			keepLoaded && queryKey === seedQueryKey
				? [...fresh, ...rows.filter((row) => !freshIds.has(row._id))]
				: fresh;
		setSeed(objects);
		setSeedQueryKey(queryKey);
		setRows(next);
		setCountAll(countAllOf(objects));
		setLeavingIds((prev) => {
			if (!prev.size) return prev;
			const listed = new Set(next.map((row) => row._id));
			return new Set([...prev].filter((id) => listed.has(id)));
		});
		setEnteringIds(
			queryKey === seedQueryKey
				? new Set(
						fresh.filter((row) => !shown.has(row._id)).map((row) => row._id),
					)
				: new Set(),
		);
	}

	useEffect(() => {
		rowsRef.current = rows;
	}, [rows]);

	const leavingCount = rows.reduce(
		(n, row) => n + (leavingIds.has(row._id) ? 1 : 0),
		0,
	);

	useEffect(() => {
		if (syncRequest === handledSyncRef.current || leavingCount > 0) return;
		handledSyncRef.current = syncRequest;
		const lastPage = Math.max(1, Math.ceil(countAll / limit));
		if (rows.length === 0 && page > lastPage) {
			router.replace(hrefForPage(searchParams, lastPage), { scroll: false });
		} else {
			router.refresh();
		}
	}, [
		syncRequest,
		leavingCount,
		rows,
		countAll,
		limit,
		page,
		router,
		searchParams,
	]);

	const requestSync = useCallback(() => setSyncRequest((n) => n + 1), []);

	const patchRow = useCallback((id, patch) => {
		setRows((prev) =>
			prev.map((row) => (row._id === id ? { ...row, ...patch } : row)),
		);
	}, []);

	const patchAll = useCallback((patch) => {
		setRows((prev) => prev.map((row) => ({ ...row, ...patch })));
	}, []);

	const leaveRow = useCallback((id) => {
		setLeavingIds((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
		setSyncRequest((n) => n + 1);
	}, []);

	const leaveAll = useCallback(() => {
		setLeavingIds(new Set(rowsRef.current.map((row) => row._id)));
		setSyncRequest((n) => n + 1);
	}, []);

	const finishLeave = useCallback((id) => {
		setRows((prev) => prev.filter((row) => row._id !== id));
		setLeavingIds((prev) => {
			if (!prev.has(id)) return prev;
			const next = new Set(prev);
			next.delete(id);
			return next;
		});
		setCountAll((prev) => Math.max(0, prev - 1));
	}, []);

	const finishEnter = useCallback((id) => {
		setEnteringIds((prev) => {
			if (!prev.has(id)) return prev;
			const next = new Set(prev);
			next.delete(id);
			return next;
		});
	}, []);

	const appendRows = useCallback((more, total) => {
		setRows((prev) => {
			const have = new Set(prev.map((row) => row._id));
			const added = more.filter((row) => row?._id && !have.has(row._id));
			return added.length > 0 ? [...prev, ...added] : prev;
		});
		if (total !== undefined) setCountAll(total);
	}, []);

	const totalPages =
		positiveNumber(objects?.pagination?.totalpages) ||
		Math.max(1, Math.ceil(countAllOf(objects) / limit));

	const loadError =
		isFailure(objects) && !isEmptyPage(objects)
			? actionMessage(objects, "Could not load this list")
			: "";

	return {
		rows,
		visibleCount: rows.length - leavingCount,
		visibleCountAll: Math.max(0, countAll - leavingCount),
		setCountAll,
		leavingIds,
		enteringIds,
		currentPage: positiveNumber(objects?.pagination?.current) || page,
		totalPages,
		loadError,
		requestSync,
		patchRow,
		patchAll,
		leaveRow,
		leaveAll,
		finishLeave,
		finishEnter,
		appendRows,
	};
}

export function useLoadMore({ list, url }) {
	const isMountedRef = useIsMounted();
	const { rows, leavingIds, visibleCount, visibleCountAll, appendRows } = list;
	const [status, setStatus] = useState("idle");
	const [error, setError] = useState("");
	const [exhaustedAt, setExhaustedAt] = useState(null);
	const busyRef = useRef(false);
	const requestRef = useRef(0);
	const shownRef = useRef(visibleCount);

	useEffect(() => {
		shownRef.current = rows.filter((row) => !leavingIds.has(row._id)).length;
	}, [rows, leavingIds]);

	useEffect(() => {
		requestRef.current += 1;
		busyRef.current = false;
		setStatus("idle");
		setError("");
		setExhaustedAt(null);
	}, [url]);

	const hasMore =
		visibleCount < visibleCountAll && exhaustedAt !== visibleCountAll;

	const loadMore = useCallback(async () => {
		if (busyRef.current || !url) return;
		busyRef.current = true;
		const requestId = ++requestRef.current;
		setStatus("loading");
		setError("");
		const separator = url.includes("?") ? "&" : "?";
		const res = await safeFetch(
			`${url}${separator}skip=${shownRef.current}`,
			"GET",
			"no-cache",
		);
		if (!isMountedRef.current || requestId !== requestRef.current) return;
		busyRef.current = false;
		if (isEmptyPage(res)) {
			setExhaustedAt(visibleCountAll);
			setStatus("idle");
			return;
		}
		if (isFailure(res)) {
			setError(actionMessage(res, "Could not load more"));
			setStatus("error");
			return;
		}
		const more = rowsOf(res);
		const total = countAllOf(res);
		appendRows(more, total || undefined);
		if (more.length === 0) setExhaustedAt(total || visibleCountAll);
		setStatus("idle");
	}, [url, appendRows, isMountedRef, visibleCountAll]);

	return {
		hasMore,
		loading: status === "loading",
		error,
		loadMore,
	};
}

const stripeIdsFrom = (res, item) => ({
	stripe: {
		...item.stripe,
		stripeCustomerId:
			res?.data?.stripe?.stripeCustomerId ?? item.stripe?.stripeCustomerId,
		stripeAccountId:
			res?.data?.stripe?.stripeAccountId ?? item.stripe?.stripeAccountId,
	},
});

// A refund rewrites more than one field, and the row keeps the populated
// buyer it was listed with rather than the bare id the update returns
const refundFrom = (res, item) => ({
	status: res?.data?.status ?? item.status,
	paymentStatus: res?.data?.paymentStatus ?? item.paymentStatus,
	refund: res?.data?.refund ?? item.refund,
	summary: res?.data?.summary ?? item.summary,
	canRequestRefund: res?.data?.canRequestRefund ?? item.canRequestRefund,
});

// Emailing an invoice leaves the money alone and only adds to its delivery
// log, so the row keeps everything else it was listed with
const invoiceFrom = (res, item) => ({
	status: res?.data?.status ?? item.status,
	emails: res?.data?.emails ?? item.emails,
	lastSentAt: res?.data?.lastSentAt ?? item.lastSentAt,
});

// A secret token's row is its counters: revoking, resetting a window and
// changing a limit all rewrite the same handful of fields, and the row keeps
// the developer it was listed with rather than the bare id an update returns
const tokenFrom = (res, item) => ({
	active: res?.data?.active ?? item.active,
	status: res?.data?.status ?? item.status,
	revokedAt: res?.data?.revokedAt ?? item.revokedAt,
	revokedReason: res?.data?.revokedReason ?? item.revokedReason,
	requestLimitOverride:
		res?.data?.requestLimitOverride === undefined
			? item.requestLimitOverride
			: res.data.requestLimitOverride,
	usage: res?.data?.usage ?? item.usage,
	quota: res?.quota ?? item.quota,
});

// A scheduled row keeps the date the dialog sent, unless the API published it
// right away because that moment had already gone by
const scheduleFrom = (res, item) => ({
	status: res?.data?.status ?? "scheduled",
	scheduledAt: res?.data?.scheduledAt ?? item.scheduledAt,
	publishedAt: res?.data?.publishedAt ?? item.publishedAt,
});

const ROW_ACTIONS = {
	archived: {
		path: "trashit",
		patch: { status: "archived" },
		verb: "archive",
		done: "archived",
	},
	acquired: {
		path: "acquireit",
		patch: { status: "acquired" },
		verb: "acquire",
		done: "acquired",
	},
	disposed: {
		path: "disposeit",
		patch: { status: "disposed" },
		verb: "dispose",
		done: "disposed",
	},
	draft: {
		path: "draftit",
		patch: { status: "draft" },
		verb: "draft",
		done: "drafted",
	},
	publish: {
		path: "publishit",
		patch: { status: "published" },
		verb: "publish",
		done: "published",
	},
	trash: {
		path: "trashit",
		// The API names that shelf, not us: posts come back as "trash" and
		// discounts as "trashed", and a code also loses its active flag
		patch: (res) => ({
			status: res?.data?.status ?? "trash",
			...(res?.data?.active === undefined ? {} : { active: res.data.active }),
		}),
		verb: "trash",
		done: "trashed",
	},
	feature: {
		path: "featureit",
		patch: { featured: true },
		verb: "feature",
		done: "featured",
	},
	unfeature: {
		path: "unfeatureit",
		patch: { featured: false },
		verb: "unfeature",
		done: "unfeatured",
	},
	activate: {
		path: "activateit",
		patch: { active: true },
		verb: "activate",
		done: "activated",
	},
	disactivate: {
		path: "disactivateit",
		patch: { active: false },
		verb: "deactivate",
		done: "deactivated",
	},
	ship: {
		path: "shipit",
		patch: { status: "shipped" },
		verb: "mark as shipped",
		done: "marked as shipped",
	},
	deliver: {
		path: "deliverit",
		patch: { status: "delivered" },
		verb: "mark as delivered",
		done: "marked as delivered",
	},
	voidInvoice: {
		path: "voidit",
		patch: (res, item) => ({
			status: res?.data?.status ?? "void",
			voidedAt: res?.data?.voidedAt ?? item.voidedAt,
		}),
		verb: "void",
		done: "voided",
	},
	usageCount: {
		path: "usagecount",
		patch: {},
		verb: "update the usage count of",
		done: "usage count updated",
	},
	revokeToken: {
		path: "revokeit",
		patch: tokenFrom,
		verb: "revoke",
		done: "revoked",
	},
	resetTokenUsage: {
		path: "resetit",
		patch: tokenFrom,
		verb: "reset the window of",
		done: "window reset",
	},
	assignStripeCustomerId: {
		endpoint: "/noadmin/stripe/accounts",
		path: "assignstripecustomerid",
		body: { website: "beFree" },
		patch: stripeIdsFrom,
		verb: "assign a Stripe customer ID to",
		done: "now has a Stripe customer ID",
	},
	assignStripeAccountId: {
		endpoint: "/noadmin/stripe/accounts",
		path: "assignstripeaccountid",
		body: { website: "beFree" },
		patch: stripeIdsFrom,
		verb: "assign a Stripe account ID to",
		done: "now has a Stripe account ID",
	},
	assignStripeId: {
		endpoint: "/noadmin/stripe/accounts",
		path: "assignstripeid",
		body: { website: "beFree" },
		patch: stripeIdsFrom,
		verb: "assign Stripe customer and account IDs to",
		done: "now has Stripe customer and account IDs",
	},
	updateStripeSellerAccount: {
		endpoint: "/noadmin/stripe/accounts",
		path: (id) => `updateseller/${id}`,
		patch: {},
		verb: "sync the Stripe seller account of",
		done: "synced with their Stripe seller account",
	},
	assignStripeOnBoardingLink: {
		endpoint: "/noadmin/stripe/accounts",
		path: "assignstripeonboardinglink",
		body: { website: process.env.NEXT_PUBLIC_WEBSITE_NAME },
		patch: {},
		verb: "send a Stripe onboarding link to",
		done: "was emailed a Stripe onboarding link",
	},
	assignReferralCode: {
		endpoint: "/noadmin/users",
		path: "assignreferralcode",
		patch: {},
		verb: "assign a referral code to",
		done: "now has a referral code",
	},
	// The site switches, which live on the settings record rather than on a
	// status, so they patch their own field and never move the row. The root
	// layout holds the settings record in the fetch cache, hence `revalidate`
	enableMaintenance: {
		path: (id) => `${id}/maintenance/enable`,
		patch: { maintenance: true },
		verb: "turn maintenance mode on for",
		done: "now has maintenance mode on",
		revalidate: true,
	},
	disableMaintenance: {
		path: (id) => `${id}/maintenance/disable`,
		patch: { maintenance: false },
		verb: "turn maintenance mode off for",
		done: "now has maintenance mode off",
		revalidate: true,
	},
	enableInspectElement: {
		path: (id) => `${id}/inspectelement/enable`,
		patch: { inspectElement: true },
		verb: "allow inspect element on",
		done: "now allows inspect element",
		revalidate: true,
	},
	disableInspectElement: {
		path: (id) => `${id}/inspectelement/disable`,
		patch: { inspectElement: false },
		verb: "block inspect element on",
		done: "now blocks inspect element",
		revalidate: true,
	},
};

const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export function useAdminListActions({
	list,
	endpoint,
	noun,
	nounPlural = noun + "s",
	statusFilter = "",
	// Orders are listed by where their refund got to, not by their status
	refundFilter = "",
	bulkBody = {},
	usageCountAllEndpoint = "",
	// What the bulk PUT does to a row and what to call it. Most sections put
	// everything on the trash shelf; secret tokens are switched off instead
	trashAllPatch = { status: "trash" },
	trashAllText = "",
}) {
	const isMountedRef = useIsMounted();
	const { patchRow, patchAll, leaveRow, leaveAll, setCountAll, requestSync } =
		list;
	const busyRef = useRef(new Map());
	const [busy, setBusy] = useState({});
	const bulkBusyRef = useRef(false);
	const [trashingAll, setTrashingAll] = useState(false);
	const [deletingAll, setDeletingAll] = useState(false);
	const [countingAll, setCountingAll] = useState(false);

	const setRowBusy = (id, action) => {
		if (action) busyRef.current.set(id, action);
		else busyRef.current.delete(id);
		setBusy(Object.fromEntries(busyRef.current));
	};

	const isBusy = (id, action) => busy[id] === action;

	const runRowAction = async (item, action, request) => {
		if (!item?._id)
			return { status: "error", message: `This ${noun} has no id` };
		if (busyRef.current.has(item._id)) {
			return {
				status: "error",
				message: `This ${noun} is still being updated`,
			};
		}
		setRowBusy(item._id, action);
		const res = await safeFetch(...request);
		if (isMountedRef.current) setRowBusy(item._id, null);
		return res;
	};

	const rowAction = (action) => async (item) => {
		const {
			endpoint: actionEndpoint = endpoint,
			path,
			body,
			patch,
			verb,
			done,
			revalidate,
		} = ROW_ACTIONS[action];
		const route =
			typeof path === "function" ? path(item?._id) : `${item?._id}/${path}`;
		const res = await runRowAction(item, action, [
			`${actionEndpoint}/${route}`,
			"PUT",
			"no-cache",
			body,
		]);
		if (!isMountedRef.current) return res;
		if (isFailure(res)) {
			toast.error(actionMessage(res, `Could not ${verb} the ${noun}`));
			return res;
		}
		toast.success(`${capitalize(noun)} ${done}`);
		if (revalidate) await revalidateLayout();
		if (!isMountedRef.current) return res;
		const fields = typeof patch === "function" ? patch(res, item) : patch;
		patchRow(item._id, fields);
		if (statusFilter && fields.status && fields.status !== statusFilter) {
			leaveRow(item._id);
		} else {
			requestSync();
		}
		return res;
	};

	const handleArchiveIt = rowAction("archived");
	const handleAcquireIt = rowAction("acquired");
	const handleDisposeIt = rowAction("disposed");
	const handleDraftIt = rowAction("draft");
	const handlePublishIt = rowAction("publish");
	const handleTrashIt = rowAction("trash");
	const handleFeatureIt = rowAction("feature");
	const handleUnfeatureIt = rowAction("unfeature");
	const handleActivateIt = rowAction("activate");
	const handleDisactivateIt = rowAction("disactivate");
	const handleUsageCountIt = rowAction("usageCount");
	const handleAssignStripeCustomerId = rowAction("assignStripeCustomerId");
	const handleAssignStripeAccountId = rowAction("assignStripeAccountId");
	const handleAssignStripeId = rowAction("assignStripeId");
	const handleUpdateStripeSellerAccount = rowAction(
		"updateStripeSellerAccount",
	);
	const handleAssignStripeOnBoardingLink = rowAction(
		"assignStripeOnBoardingLink",
	);
	const handleAssignReferralCode = rowAction("assignReferralCode");
	const handleEnableMaintenance = rowAction("enableMaintenance");
	const handleDisableMaintenance = rowAction("disableMaintenance");
	const handleEnableInspectElement = rowAction("enableInspectElement");
	const handleDisableInspectElement = rowAction("disableInspectElement");

	// Built when the row is clicked rather than while the list renders
	const handleShipIt = (item) => rowAction("ship")(item);
	const handleDeliverIt = (item) => rowAction("deliver")(item);

	// Scheduling carries the date the dialog collected, so it takes a body
	// instead of coming from ROW_ACTIONS. A failure stays quiet here: the modal
	// shows it inline and keeps itself open. A moment that has already gone by
	// comes back published, which is what the row is patched with
	const handleScheduleIt = async (item, body) => {
		const res = await runRowAction(item, "schedule", [
			`${endpoint}/${item?._id}/scheduleit`,
			"PUT",
			"no-cache",
			body,
		]);
		if (!isMountedRef.current || isFailure(res)) return res;
		toast.success(`${capitalize(noun)} ${res?.data?.status ?? "scheduled"}`);
		const fields = scheduleFrom(res, item);
		patchRow(item._id, fields);
		if (statusFilter && fields.status !== statusFilter) {
			leaveRow(item._id);
		} else {
			requestSync();
		}
		return res;
	};

	// The two money actions carry what the modal collected, so they take a body
	// instead of coming from ROW_ACTIONS. A failure stays quiet here: the modal
	// shows it inline and keeps itself open
	const settleRefund = async (item, action, path, body, done) => {
		const res = await runRowAction(item, action, [
			`${endpoint}/${item?._id}/${path}`,
			"PUT",
			"no-cache",
			body,
		]);
		if (!isMountedRef.current || isFailure(res)) return res;
		toast.success(done);
		const fields = refundFrom(res, item);
		patchRow(item._id, fields);
		if (refundFilter && fields.refund?.status !== refundFilter) {
			leaveRow(item._id);
		} else {
			requestSync();
		}
		return res;
	};

	const handleRefundIt = (item, body) =>
		settleRefund(
			item,
			"refund",
			"refundit",
			body,
			`${capitalize(noun)} refunded`,
		);

	const handleRejectRefundIt = (item, body) =>
		settleRefund(
			item,
			"rejectRefund",
			"rejectrefundit",
			body,
			"Refund turned down",
		);

	// Sending an invoice out again carries what the modal collected, so it
	// takes a body like the refund actions do. A failure stays quiet: the
	// modal shows it inline and keeps itself open. Nothing moves shelf either,
	// a sent invoice sits exactly where it was
	const handleSendIt = async (item, body) => {
		const res = await runRowAction(item, "send", [
			`${endpoint}/${item?._id}/sendit`,
			"PUT",
			"no-cache",
			body,
		]);
		if (!isMountedRef.current || isFailure(res)) return res;
		toast.success(`${capitalize(noun)} sent`);
		patchRow(item._id, invoiceFrom(res, item));
		requestSync();
		return res;
	};

	const handleVoidIt = (item) => rowAction("voidInvoice")(item);

	const handleRevokeTokenIt = (item) => rowAction("revokeToken")(item);
	const handleResetTokenUsageIt = (item) => rowAction("resetTokenUsage")(item);

	// Giving one website its own allowance carries the number the modal
	// collected, so it takes a body. An empty one hands the token back to its
	// developer's plan. A failure stays quiet: the modal shows it inline
	const handleSetTokenLimitIt = async (item, body) => {
		const res = await runRowAction(item, "limit", [
			`${endpoint}/${item?._id}/limit`,
			"PUT",
			"no-cache",
			body,
		]);
		if (!isMountedRef.current || isFailure(res)) return res;
		toast.success(`${capitalize(noun)} limit saved`);
		patchRow(item._id, tokenFrom(res, item));
		requestSync();
		return res;
	};

	const handleDeleteIt = async (item, options) => {
		const res = await runRowAction(item, "delete", [
			`${endpoint}/${item?._id}/permanently${forceQuery(options)}`,
			"DELETE",
			"no-cache",
		]);
		if (!isMountedRef.current || isFailure(res)) return res;
		toast.success(`${capitalize(noun)} deleted`);
		return res;
	};

	const runBulk = async (setFlag, request) => {
		if (bulkBusyRef.current) {
			return {
				status: "error",
				message: "Another bulk action is still running",
			};
		}
		bulkBusyRef.current = true;
		setFlag(true);
		const res = await safeFetch(...request);
		bulkBusyRef.current = false;
		if (isMountedRef.current) setFlag(false);
		return res;
	};

	const handleTrashAll = async () => {
		const res = await runBulk(setTrashingAll, [
			`${endpoint}/deleteall`,
			"PUT",
			"no-cache",
			bulkBody,
		]);
		if (!isMountedRef.current || isFailure(res)) return res;
		toast.success(trashAllText || `All ${nounPlural} trashed`);
		patchAll(trashAllPatch);
		if (statusFilter && statusFilter !== trashAllPatch.status) {
			setCountAll(0);
			leaveAll();
		} else {
			requestSync();
		}
		return res;
	};

	const handleDeleteAll = async (options) => {
		const res = await runBulk(setDeletingAll, [
			`${endpoint}/deleteall/permanently${forceQuery(options)}`,
			"DELETE",
			"no-cache",
			bulkBody,
		]);
		if (!isMountedRef.current || isFailure(res)) return res;
		toast.success(`All ${nounPlural} deleted`);
		setCountAll(0);
		leaveAll();
		return res;
	};

	const handleUsageCountAll = async () => {
		const res = await runBulk(setCountingAll, [
			usageCountAllEndpoint,
			"PUT",
			"no-cache",
		]);
		if (!isMountedRef.current) return res;
		if (isFailure(res)) {
			toast.error(actionMessage(res, "Could not update the usage counts"));
			return res;
		}
		toast.success("Usage counts updated");
		requestSync();
		return res;
	};

	return {
		isBusy,
		handleArchiveIt,
		handleAcquireIt,
		handleDisposeIt,
		handleDraftIt,
		handlePublishIt,
		handleTrashIt,
		handleScheduleIt,
		handleFeatureIt,
		handleUnfeatureIt,
		handleActivateIt,
		handleDisactivateIt,
		handleUsageCountIt,
		handleAssignStripeCustomerId,
		handleAssignStripeAccountId,
		handleAssignStripeId,
		handleUpdateStripeSellerAccount,
		handleAssignStripeOnBoardingLink,
		handleAssignReferralCode,
		handleEnableMaintenance,
		handleDisableMaintenance,
		handleEnableInspectElement,
		handleDisableInspectElement,
		handleShipIt,
		handleDeliverIt,
		handleRefundIt,
		handleRejectRefundIt,
		handleSendIt,
		handleVoidIt,
		handleRevokeTokenIt,
		handleResetTokenUsageIt,
		handleSetTokenLimitIt,
		handleDeleteIt,
		trashingAll,
		deletingAll,
		countingAll,
		handleTrashAll,
		handleDeleteAll,
		handleUsageCountAll,
	};
}
