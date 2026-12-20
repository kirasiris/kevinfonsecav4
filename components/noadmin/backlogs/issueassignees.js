"use client";
import {
	useCallback,
	useEffect,
	useId,
	useMemo,
	useRef,
	useState,
} from "react";
import Image from "next/image";
import {
	actionMessage,
	shakeElement,
} from "@/components/global/actionfeedback";
import { useIsMounted } from "@/components/global/filemanagerui";
import {
	isEmptyPage,
	isFailure,
	safeFetch,
} from "@/helpers/filemanagerhelpers";
import { assigneeIdsOf, userDirectoryQuery } from "@/helpers/issueboard";

const EMPTY_DIRECTORY = {
	users: [],
	page: 0,
	hasMore: true,
	status: "idle",
	error: "",
};

const STACK_LIMIT = 3;
const STACK_RING = "0 0 0 2px var(--bs-card-bg, var(--bs-body-bg))";
const LIST_STYLE = { maxHeight: "14rem" };

export const userName = (user) =>
	user?.name || user?.username || "Unknown user";

const avatarOf = (user) => user?.files?.avatar?.location?.secure_location || "";

const initialsOf = (user) =>
	(user?.name || user?.username || "")
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((word) => word[0].toUpperCase())
		.join("") || "?";

const matchesUser = (user, needle) =>
	!needle ||
	[user.name, user.username].some(
		(value) =>
			typeof value === "string" && value.toLowerCase().includes(needle),
	);

const mergeUsers = (users, data) => {
	const seen = new Set(users.map((user) => user._id));
	const fresh = [];
	for (const user of Array.isArray(data) ? data : []) {
		if (user?._id && !seen.has(user._id)) {
			seen.add(user._id);
			fresh.push(user);
		}
	}
	return fresh.length ? [...users, ...fresh] : users;
};

const applyUsersPage = (directory, res, page) => {
	if (isEmptyPage(res)) {
		return { ...directory, page, hasMore: false, status: "idle", error: "" };
	}
	if (isFailure(res)) {
		return {
			...directory,
			status: "error",
			error: actionMessage(res, "Could not load the users."),
		};
	}
	const data = Array.isArray(res?.data) ? res.data : [];
	return {
		users: mergeUsers(directory.users, data),
		page,
		hasMore: data.length > 0 && Boolean(res?.pagination?.next),
		status: "idle",
		error: "",
	};
};

export function useUserDirectory(seed) {
	const isMountedRef = useIsMounted();
	const directoryRef = useRef(null);
	if (directoryRef.current === null) {
		directoryRef.current =
			seed === undefined
				? EMPTY_DIRECTORY
				: applyUsersPage(EMPTY_DIRECTORY, seed, 1);
	}
	const [directory, setDirectory] = useState(directoryRef.current);
	const loadingRef = useRef(false);

	const loadMore = useCallback(async () => {
		const current = directoryRef.current;
		if (loadingRef.current || !current.hasMore) return;
		loadingRef.current = true;
		const page = current.page + 1;
		directoryRef.current = { ...current, status: "loading", error: "" };
		setDirectory(directoryRef.current);
		const res = await safeFetch(
			`/global/users${userDirectoryQuery(page)}`,
			"GET",
			"no-cache",
		);
		loadingRef.current = false;
		if (!isMountedRef.current) return;
		directoryRef.current = applyUsersPage(directoryRef.current, res, page);
		setDirectory(directoryRef.current);
	}, [isMountedRef]);

	const byId = useMemo(
		() => new Map(directory.users.map((user) => [user._id, user])),
		[directory.users],
	);

	return useMemo(
		() => ({ ...directory, byId, loadMore }),
		[directory, byId, loadMore],
	);
}

export const UserAvatar = ({ user, size = 20 }) => {
	const src = avatarOf(user);
	if (src) {
		return (
			<Image
				src={src}
				alt=""
				width={size}
				height={size}
				className="flex-shrink-0 rounded-circle object-fit-cover"
			/>
		);
	}
	return (
		<span
			aria-hidden="true"
			className="flex-shrink-0 d-inline-flex align-items-center justify-content-center rounded-circle bg-secondary-subtle text-secondary-emphasis fw-semibold"
			style={{
				width: size,
				height: size,
				fontSize: Math.round(size * 0.45),
			}}
		>
			{initialsOf(user)}
		</span>
	);
};

export const AssigneeStack = ({ ids = [], directory = null }) => {
	if (!ids.length) return null;
	const users = ids.map((id) => directory?.get(id) || { _id: id });
	const names = users.map(userName).join(", ");
	const extra = users.length - STACK_LIMIT;

	return (
		<span className="d-inline-flex align-items-center" title={names}>
			<span className="visually-hidden">Assignees: {names}</span>
			{users.slice(0, STACK_LIMIT).map((user, index) => (
				<span
					key={user._id}
					aria-hidden="true"
					className="d-inline-flex rounded-circle"
					style={{
						boxShadow: STACK_RING,
						marginInlineStart: index ? "-0.375rem" : undefined,
					}}
				>
					<UserAvatar user={user} size={20} />
				</span>
			))}
			{extra > 0 && (
				<span aria-hidden="true" className="ms-1">
					+{extra}
				</span>
			)}
		</span>
	);
};

export const AssigneePicker = ({
	issue = null,
	directory,
	onAssign = async () => {},
}) => {
	const baseId = useId();
	const inputId = `${baseId}-input`;
	const listId = `${baseId}-list`;
	const isMountedRef = useIsMounted();
	const rootRef = useRef(null);
	const comboRef = useRef(null);
	const inputRef = useRef(null);
	const listRef = useRef(null);
	const pendingRef = useRef(new Map());
	const [pending, setPending] = useState({});
	const [query, setQuery] = useState("");
	const [open, setOpen] = useState(false);
	const [activeIndex, setActiveIndex] = useState(-1);
	const [error, setError] = useState("");
	const [announcement, setAnnouncement] = useState("");

	useEffect(() => {
		const form = rootRef.current?.closest("form");
		if (!form) return;
		const handleReset = () => {
			setQuery("");
			setOpen(false);
			setActiveIndex(-1);
			setError("");
		};
		form.addEventListener("reset", handleReset);
		return () => form.removeEventListener("reset", handleReset);
	}, []);

	useEffect(() => {
		if (!open || activeIndex < 0) return;
		listRef.current?.children[activeIndex]?.scrollIntoView({
			block: "nearest",
		});
	}, [open, activeIndex]);

	const assigned = assigneeIdsOf(issue);
	const assignedSet = new Set(assigned);
	const chips = [
		...assigned,
		...Object.keys(pending).filter(
			(id) => pending[id] === "add" && !assignedSet.has(id),
		),
	];
	const taken = new Set(chips);
	const needle = query.trim().toLowerCase();
	const suggestions = directory.users.filter(
		(user) => !taken.has(user._id) && matchesUser(user, needle),
	);
	const activeUser = open ? suggestions[activeIndex] : undefined;
	const listShown = open && suggestions.length > 0;
	const divider = suggestions.length ? " border-top" : "";

	const setPendingFor = (userId, action) => {
		if (action) pendingRef.current.set(userId, action);
		else pendingRef.current.delete(userId);
		setPending(Object.fromEntries(pendingRef.current));
	};

	const run = async (userId, assign) => {
		if (!issue || pendingRef.current.has(userId)) return;
		const name = userName(directory.byId.get(userId));
		setPendingFor(userId, assign ? "add" : "remove");
		setError("");
		const res = await onAssign(issue, userId, assign);
		if (!isMountedRef.current) return;
		setPendingFor(userId, null);
		if (isFailure(res)) {
			setError(
				actionMessage(
					res,
					assign ? `Could not assign ${name}.` : `Could not unassign ${name}.`,
				),
			);
			shakeElement(rootRef.current);
			return;
		}
		setAnnouncement(assign ? `Assigned ${name}.` : `Unassigned ${name}.`);
	};

	const ensureUsers = () => {
		if (
			!directory.users.length &&
			directory.hasMore &&
			directory.status === "idle"
		) {
			directory.loadMore();
		}
	};

	const openList = () => {
		setOpen(true);
		ensureUsers();
	};

	const closeList = () => {
		setOpen(false);
		setActiveIndex(-1);
	};

	const select = (user) => {
		setQuery("");
		setActiveIndex(-1);
		run(user._id, true);
	};

	const unassign = (userId) => {
		inputRef.current?.focus();
		run(userId, false);
	};

	const handleKeyDown = (e) => {
		if (e.nativeEvent.isComposing || e.keyCode === 229) return;
		if (e.key === "ArrowDown") {
			e.preventDefault();
			if (!open) openList();
			setActiveIndex((index) => Math.min(index + 1, suggestions.length - 1));
		} else if (e.key === "ArrowUp") {
			e.preventDefault();
			setActiveIndex((index) => Math.max(index - 1, 0));
		} else if (e.key === "Enter") {
			e.preventDefault();
			if (activeUser) select(activeUser);
		} else if (e.key === "Escape" && (open || query)) {
			e.preventDefault();
			e.stopPropagation();
			if (open) closeList();
			else setQuery("");
		}
	};

	return (
		<div ref={rootRef}>
			<label htmlFor={inputId} className="form-label">
				Assignees
			</label>
			{chips.length > 0 ? (
				<ul
					className="list-unstyled d-flex flex-wrap gap-1 mb-2"
					aria-label="Assigned users"
				>
					{chips.map((id) => {
						const user = directory.byId.get(id) || { _id: id };
						const name = userName(user);
						const action = pending[id];
						return (
							<li
								key={id}
								className={`d-inline-flex align-items-center gap-1 border rounded-pill small py-1 ps-1 pe-2 ${action ? "opacity-75" : ""}`}
								aria-busy={action ? true : undefined}
							>
								<UserAvatar user={user} size={20} />
								<span className="text-truncate" style={{ maxWidth: "9rem" }}>
									{name}
								</span>
								{action ? (
									<span
										className="spinner-border text-body-secondary"
										style={{ width: "0.75rem", height: "0.75rem" }}
										role="status"
									>
										<span className="visually-hidden">
											{action === "add" ? "Assigning" : "Unassigning"} {name}
										</span>
									</span>
								) : (
									<button
										type="button"
										className="btn-close"
										style={{ fontSize: "0.5rem" }}
										aria-label={`Unassign ${name}`}
										onClick={() => unassign(id)}
									/>
								)}
							</li>
						);
					})}
				</ul>
			) : (
				<p className="small text-body-secondary mb-2">
					No one is assigned yet.
				</p>
			)}
			<div
				ref={comboRef}
				className="position-relative"
				onBlur={(e) => {
					if (!comboRef.current?.contains(e.relatedTarget)) closeList();
				}}
			>
				<input
					ref={inputRef}
					id={inputId}
					type="text"
					role="combobox"
					autoComplete="off"
					className="form-control form-control-sm"
					placeholder="Add assignee..."
					aria-expanded={listShown}
					aria-controls={listShown ? listId : undefined}
					aria-autocomplete="list"
					aria-activedescendant={
						activeUser ? `${baseId}-${activeUser._id}` : undefined
					}
					value={query}
					onChange={(e) => {
						setQuery(e.target.value);
						setActiveIndex(0);
						setOpen(true);
					}}
					onFocus={ensureUsers}
					onClick={openList}
					onKeyDown={handleKeyDown}
				/>
				{open && (
					<div
						className="card position-absolute top-100 start-0 end-0 mt-1 shadow z-3 overflow-hidden"
						onMouseDown={(e) => e.preventDefault()}
					>
						{suggestions.length > 0 && (
							<ul
								ref={listRef}
								id={listId}
								role="listbox"
								aria-label="Users"
								className="list-unstyled mb-0 py-1 overflow-auto"
								style={LIST_STYLE}
							>
								{suggestions.map((user, index) => {
									const active = index === activeIndex;
									return (
										<li
											key={user._id}
											id={`${baseId}-${user._id}`}
											role="option"
											aria-selected={active}
											className={`d-flex align-items-center gap-2 px-2 py-1 small ${active ? "bg-primary-subtle text-primary-emphasis" : ""}`}
											style={{ cursor: "pointer" }}
											onMouseEnter={() => setActiveIndex(index)}
											onClick={() => select(user)}
										>
											<UserAvatar user={user} size={24} />
											<span
												className="d-flex flex-column lh-sm"
												style={{ minWidth: 0 }}
											>
												<span className="text-truncate">{userName(user)}</span>
												{user.username && (
													<span className="text-truncate text-body-secondary">
														@{user.username}
													</span>
												)}
											</span>
										</li>
									);
								})}
							</ul>
						)}
						{directory.status === "loading" && suggestions.length === 0 ? (
							<ul
								className="list-unstyled mb-0 py-1 placeholder-glow"
								role="status"
								aria-label="Loading users"
							>
								{[0, 1, 2].map((index) => (
									<li
										key={index}
										className="d-flex align-items-center gap-2 px-2 py-1 small"
										aria-hidden="true"
									>
										<span
											className="placeholder rounded-circle flex-shrink-0"
											style={{ width: 24, height: 24 }}
										/>
										<span className="d-flex flex-column flex-grow-1 lh-sm gap-1">
											<span
												className="placeholder"
												style={{ width: `${10 + index * 3}ch` }}
											/>
											<span
												className="placeholder"
												style={{ width: `${7 + index * 2}ch` }}
											/>
										</span>
									</li>
								))}
							</ul>
						) : directory.status === "loading" ? (
							<div
								className={`d-flex align-items-center gap-2 px-2 py-2 small text-body-secondary${divider}`}
								role="status"
							>
								<span
									className="spinner-border spinner-border-sm"
									aria-hidden="true"
								/>
								Loading users...
							</div>
						) : directory.status === "error" ? (
							<div
								className={`d-flex align-items-center justify-content-between gap-2 px-2 py-2 small${divider}`}
							>
								<span className="text-danger">{directory.error}</span>
								<button
									type="button"
									className="btn btn-link btn-sm p-0"
									onClick={directory.loadMore}
								>
									Retry
								</button>
							</div>
						) : (
							<>
								{suggestions.length === 0 && (
									<p className="px-2 py-2 mb-0 small text-body-secondary">
										{needle
											? "No users match."
											: directory.users.length
												? "Everyone is assigned."
												: "No users found."}
									</p>
								)}
								{directory.hasMore && (
									<div className="px-2 py-1 border-top">
										<button
											type="button"
											className="btn btn-link btn-sm p-0"
											onClick={directory.loadMore}
										>
											Load more users
										</button>
									</div>
								)}
							</>
						)}
					</div>
				)}
			</div>
			{error && (
				<div className="small text-danger mt-1" role="alert">
					{error}
				</div>
			)}
			<span className="visually-hidden" aria-live="polite" aria-atomic="true">
				{announcement}
			</span>
		</div>
	);
};
