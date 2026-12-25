"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

/**
 * Signing out in one tab signs out in all of them.
 *
 * The session is a cookie and every page is rendered on the server, so a tab
 * that was already open keeps showing a signed in menu — and a signed in
 * dashboard — long after another tab logged out. Nothing tells it otherwise
 * until it navigates.
 *
 * So the tab that logs out says so, and the others re-read the page from the
 * server. They do not force anybody to the login page: the refresh re-runs
 * the layouts, and the ones that guard a section already redirect a signed
 * out visitor, while a public page simply loses its menu entries.
 *
 * Two ways round, because one of them is not always there:
 *  - BroadcastChannel, which every current browser has
 *  - a localStorage write, which older Safari sees through the storage event
 *
 * And one safety net: a session can also end without any tab saying so, when
 * the API rejects the token and the server clears the cookie mid request. The
 * cookie that carries the account id is readable here, so coming back to a
 * tab checks it against the one the page was rendered with.
 */

const CHANNEL_NAME = "auth";
const STORAGE_KEY = "authEvent";
const ACCOUNT_COOKIE = "userId";

const readAccountCookie = () => {
	if (typeof document === "undefined") return "";

	const match = document.cookie.match(
		new RegExp(`(?:^|;\\s*)${ACCOUNT_COOKIE}=([^;]*)`),
	);

	return match ? decodeURIComponent(match[1]) : "";
};

/**
 * Tell the other tabs that this one signed in or out. Called before the
 * server action runs, because logging out ends in a redirect and nothing
 * after the await would get the chance
 */
export const broadcastAuthChange = (type = "logout") => {
	if (typeof window === "undefined") return;

	const message = { type, at: Date.now() };

	try {
		if (typeof BroadcastChannel === "function") {
			const channel = new BroadcastChannel(CHANNEL_NAME);
			channel.postMessage(message);
			channel.close();
		}
	} catch (_) {
		/* a tab that cannot announce it is still logged out itself */
	}

	try {
		// Same tab writes are not delivered to the writer, which is what we
		// want: only the other tabs have anything to do
		window.localStorage.setItem(STORAGE_KEY, JSON.stringify(message));
	} catch (_) {
		/* private mode, full quota: the channel above is the usual path */
	}
};

const AuthSync = ({ userId = "" }) => {
	const router = useRouter();
	// What this tab believes it is signed in as. Seeded from the server render
	// when there is one, so a logout during the first load is still caught
	const accountRef = useRef(`${userId || ""}`);

	useEffect(() => {
		accountRef.current = `${userId || ""}` || readAccountCookie();
	}, [userId]);

	useEffect(() => {
		const sync = () => {
			accountRef.current = readAccountCookie();
			router.refresh();
		};

		const onMessage = (event) => {
			const type = event?.data?.type;

			if (type === "logout" || type === "login") sync();
		};

		const onStorage = (event) => {
			if (event.key === STORAGE_KEY && event.newValue) sync();
		};

		// Back on this tab: the cookie is the truth, whoever changed it
		const onLook = () => {
			if (document.visibilityState === "hidden") return;
			if (readAccountCookie() === accountRef.current) return;

			sync();
		};

		let channel = null;

		try {
			if (typeof BroadcastChannel === "function") {
				channel = new BroadcastChannel(CHANNEL_NAME);
				channel.addEventListener("message", onMessage);
			}
		} catch (_) {
			channel = null;
		}

		window.addEventListener("storage", onStorage);
		document.addEventListener("visibilitychange", onLook);
		window.addEventListener("focus", onLook);

		return () => {
			if (channel) {
				channel.removeEventListener("message", onMessage);
				channel.close();
			}

			window.removeEventListener("storage", onStorage);
			document.removeEventListener("visibilitychange", onLook);
			window.removeEventListener("focus", onLook);
		};
	}, [router]);

	return null;
};

export default AuthSync;
