"use client";
export const PanelEmpty = () => {
	return <p className="small text-center py-5 mb-0">No data available yet.</p>;
};

const Panel = ({
	title = ``,
	subtitle = ``,
	colClasses = `col-lg-6`,
	cardClasses = ``,
	isEmpty = false,
	bare = false,
	children,
}) => {
	const card = (
		<div className="card h-100">
			<div className="card-header">
				{title}
				{subtitle && <small className="d-block">{subtitle}</small>}
			</div>
			<div
				className={`card-body d-grid ${cardClasses}`}
				style={{ gridTemplateColumns: "minmax(0, 1fr)" }}
			>
				{isEmpty ? <PanelEmpty /> : <div>{children}</div>}
			</div>
		</div>
	);

	return bare ? card : <div className={`${colClasses} mb-3`}>{card}</div>;
};

export default Panel;
