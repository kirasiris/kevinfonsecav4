"use client";

const Toggletheme = () => {
	const changeTheme = () => {
		const color = document.body.classList.contains("dark-mode")
			? "light-mode"
			: "dark-mode";
		localStorage.setItem("themeColor", color);
		document.body.classList.remove("light-mode", "dark-mode");
		document.body.classList.add(color);
	};

	return (
		<button
			className="btn btn-secondary btn-sm"
			onClick={changeTheme}
			type="button"
			aria-label="Toggle dark mode"
		>
			<span className="theme-icon-light" aria-hidden="true">
				🌞
			</span>
			<span className="theme-icon-dark" aria-hidden="true">
				🌕
			</span>
		</button>
	);
};

export default Toggletheme;
