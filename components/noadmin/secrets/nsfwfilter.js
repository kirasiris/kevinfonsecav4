import Link from "next/link";

const OPTIONS = [
	{ value: "", label: "All" },
	{ value: "false", label: "Safe for work" },
	{ value: "true", label: "NSFW" },
];

export const nsfwValueOf = (searchParams = {}) =>
	searchParams.nsfw === "true" || searchParams.nsfw === "false"
		? searchParams.nsfw
		: "";

export const nsfwQueryOf = (searchParams = {}) => {
	const value = nsfwValueOf(searchParams);
	return value ? `&nsfw=${value}` : "";
};

const NsfwFilter = ({ pathname = "", searchParams = {} }) => {
	const current = nsfwValueOf(searchParams);

	const hrefFor = (value) => {
		const { page, nsfw, ...rest } = searchParams;
		return { pathname, query: value ? { ...rest, nsfw: value } : rest };
	};

	return (
		<nav
			className="d-flex flex-wrap align-items-center gap-2 mb-1"
			aria-label="Filter secrets by content"
		>
			<span className="small text-body-secondary">Content</span>
			<div className="btn-group btn-group-sm">
				{OPTIONS.map(({ value, label }) => {
					const active = value === current;
					return (
						<Link
							key={label}
							href={hrefFor(value)}
							scroll={false}
							className={`btn ${
								active
									? value === "true"
										? "btn-danger"
										: "btn-secondary"
									: "btn-outline-secondary"
							}`}
							aria-current={active ? "page" : undefined}
						>
							{label}
						</Link>
					);
				})}
			</div>
		</nav>
	);
};

export default NsfwFilter;
