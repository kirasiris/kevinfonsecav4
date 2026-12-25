// Runs inline, like ThemeScript, so the listeners are attached before the page
// is interactive. A client component would only attach them after hydration,
// leaving a window where right-click still opens the browser's own menu.
//
// Typing fields keep their context menu: the site has a rich text editor, and
// taking paste away from it would cost more than the protection is worth.
const guardScript = `(function () {
	var TYPING = "input, textarea, select, [contenteditable=''], [contenteditable='true']";

	var isTyping = function (target) {
		return !!(target && target.closest && target.closest(TYPING));
	};

	document.addEventListener(
		"contextmenu",
		function (event) {
			if (isTyping(event.target)) return;
			event.preventDefault();
		},
		true
	);

	document.addEventListener(
		"keydown",
		function (event) {
			var key = (event.key || "").toLowerCase();
			var ctrl = event.ctrlKey || event.metaKey;

			// View source
			if (ctrl && !event.shiftKey && !event.altKey && key === "u") {
				event.preventDefault();
				return;
			}

			// Developer tools
			if (key === "f12") {
				event.preventDefault();
				return;
			}

			if (ctrl && (event.shiftKey || event.altKey)) {
				if (key === "i" || key === "j" || key === "c") event.preventDefault();
			}
		},
		true
	);
})();`;

/**
 * Honours the settings model's `inspectElement` ("Enable Inspect Element" in
 * the admin settings form). While it is off, right-clicking and the view
 * source / devtools shortcuts are blocked for everybody except the signed-in
 * admin, who gets the page without this script at all.
 *
 * It is a deterrent, not a lock: devtools can still be opened from the
 * browser's own menu, and a "view-source:" address is never ours to refuse.
 */
const InspectGuard = ({ blocked = false }) =>
	blocked ? <script dangerouslySetInnerHTML={{ __html: guardScript }} /> : null;

export default InspectGuard;
