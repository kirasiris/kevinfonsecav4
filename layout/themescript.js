// Runs before the first paint (it must be the first child of <body>), so the
// saved theme is on <body> before anything renders; Toggletheme's icon follows
// that class through app.css. Earlier versions saved the misspelled "ligth-mode".
const themeScript = `(function () {
	var theme = "light-mode";
	try {
		var saved = localStorage.getItem("themeColor");
		if (saved === "ligth-mode") localStorage.setItem("themeColor", theme);
		if (saved === "dark-mode") theme = saved;
	} catch (e) {}
	document.body.classList.remove("light-mode", "dark-mode");
	document.body.classList.add(theme);
})();`;

const ThemeScript = () => (
	<script dangerouslySetInnerHTML={{ __html: themeScript }} />
);

export default ThemeScript;
