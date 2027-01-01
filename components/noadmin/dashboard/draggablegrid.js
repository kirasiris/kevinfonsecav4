"use client";
import { useCallback, useEffect, useState } from "react";

const STORAGE_PREFIX = `dashboard-layout:`;

const readSaved = (storageKey) => {
	try {
		const saved = JSON.parse(
			window.localStorage.getItem(`${STORAGE_PREFIX}${storageKey}`) || `[]`,
		);
		return Array.isArray(saved)
			? saved.filter((id) => typeof id === `string`)
			: [];
	} catch {
		return [];
	}
};

const mergeOrder = (declared, saved) => {
	const kept = [...new Set(saved)].filter((id) => declared.includes(id));

	if (kept.length === 0) return declared;

	const next = [...kept];
	declared.forEach((id, index) => {
		if (!next.includes(id)) next.splice(Math.min(index, next.length), 0, id);
	});
	return next;
};

const movedTo = (order, id, to) => {
	const from = order.indexOf(id);

	if (from === -1 || to < 0 || to >= order.length || from === to) return order;

	const next = [...order];
	next.splice(from, 1);
	next.splice(to, 0, id);
	return next;
};

const KEYBOARD_MOVES = {
	ArrowLeft: (at) => at - 1,
	ArrowUp: (at) => at - 1,
	ArrowRight: (at) => at + 1,
	ArrowDown: (at) => at + 1,
	Home: () => 0,
	End: (at, total) => total - 1,
};

const DashboardGrid = ({ storageKey = ``, items = [] }) => {
	const declared = items.map((item) => item.id);
	const declaredKey = declared.join(`|`);

	const [order, setOrder] = useState(declared);
	const [draggingId, setDraggingId] = useState(``);
	const [armedId, setArmedId] = useState(``);
	const [status, setStatus] = useState(``);

	useEffect(() => {
		const declaredNow = declaredKey ? declaredKey.split(`|`) : [];

		setOrder((prev) => {
			const next = mergeOrder(declaredNow, readSaved(storageKey));
			return next.join(`|`) === prev.join(`|`) ? prev : next;
		});
	}, [declaredKey, storageKey]);

	const save = useCallback(
		(next) => {
			try {
				window.localStorage.setItem(
					`${STORAGE_PREFIX}${storageKey}`,
					JSON.stringify(next),
				);
			} catch {}
		},
		[storageKey],
	);

	const place = useCallback(
		(id, to) => {
			setOrder((prev) => {
				const next = movedTo(prev, id, to);
				if (next !== prev) save(next);
				return next;
			});
		},
		[save],
	);

	const byId = new Map(items.map((item) => [item.id, item]));
	const rearranged = order.join(`|`) !== declaredKey;

	const reset = () => {
		try {
			window.localStorage.removeItem(`${STORAGE_PREFIX}${storageKey}`);
		} catch {}
		setOrder(declaredKey ? declaredKey.split(`|`) : []);
		setStatus(`Layout reset`);
	};

	const armFrom = (event, id) => {
		const handle = event.target?.closest?.(
			`.card-header, .dashboard-card__grip`,
		);
		setArmedId(handle ? id : ``);
	};

	const startDrag = (event, id) => {
		setDraggingId(id);
		event.dataTransfer.effectAllowed = `move`;
		try {
			event.dataTransfer.setData(`text/plain`, id);
		} catch {}
	};

	const enterSlot = (id) => {
		if (!draggingId || draggingId === id) return;

		place(draggingId, order.indexOf(id));
	};

	const allowDrop = (event) => {
		if (!draggingId) return;

		event.preventDefault();
		event.dataTransfer.dropEffect = `move`;
	};

	const drop = (event) => {
		event.preventDefault();
		setDraggingId(``);
		setArmedId(``);
	};

	const endDrag = () => {
		setDraggingId(``);
		setArmedId(``);
	};

	const moveByKey = (event, item) => {
		const move = KEYBOARD_MOVES[event.key];

		if (!move) return;

		event.preventDefault();
		const at = order.indexOf(item.id);
		const to = move(at, order.length);

		if (to === at || to < 0 || to >= order.length) return;

		place(item.id, to);
		setStatus(`${item.label} moved to position ${to + 1} of ${order.length}`);
	};

	return (
		<>
			<div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
				<small className="text-body-secondary">
					Drag a card by its header to rearrange this dashboard. Where you leave
					them is remembered in this browser.
				</small>
				{rearranged && (
					<button type="button" className="btn btn-sm btn-link" onClick={reset}>
						Reset&nbsp;layout
					</button>
				)}
			</div>
			<span className="visually-hidden" role="status" aria-live="polite">
				{status}
			</span>
			<div className="row">
				{order.map((id) => {
					const item = byId.get(id);

					if (!item) return null;

					return (
						<div
							key={id}
							className={`dashboard-card ${item.col} mb-3${
								draggingId === id ? ` dashboard-card--dragging` : ``
							}`}
							draggable={armedId === id}
							onPointerDown={(event) => armFrom(event, id)}
							onDragStart={(event) => startDrag(event, id)}
							onDragEnter={() => enterSlot(id)}
							onDragOver={allowDrop}
							onDrop={drop}
							onDragEnd={endDrag}
						>
							<div className="position-relative h-100">
								<button
									type="button"
									className="dashboard-card__grip btn btn-sm btn-link position-absolute top-0 end-0 p-1 lh-1"
									aria-label={`Move ${item.label}`}
									title="Drag to move it, or move it with the arrow keys"
									onKeyDown={(event) => moveByKey(event, item)}
								>
									<i
										className="fas fa-grip-vertical align-middle"
										aria-hidden="true"
									/>
								</button>
								{item.card}
							</div>
						</div>
					);
				})}
			</div>
		</>
	);
};

export default DashboardGrid;
