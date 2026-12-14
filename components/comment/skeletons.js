const range = (count) => Array.from({ length: count }, (_, index) => index);

const EXCERPT_WIDTHS = [
	["col-12", "col-9"],
	["col-11", "col-6"],
	["col-12", "col-10"],
];

const ARTICLE_PARAGRAPHS = [
	["col-12", "col-11", "col-7"],
	["col-12", "col-9"],
];

export const CommentCardSkeleton = ({ lines = EXCERPT_WIDTHS[0] }) => {
	return (
		<div className="card mb-3" aria-hidden="true">
			<div className="card-body d-flex gap-3 placeholder-glow">
				<span
					className="placeholder rounded-circle flex-shrink-0"
					style={{ width: 48, height: 48 }}
				/>
				<div className="flex-grow-1">
					<div className="d-flex flex-wrap align-items-center gap-2 small">
						<span className="placeholder col-2" />
						<span
							className="placeholder rounded-pill"
							style={{ width: "4.5rem" }}
						/>
						<span className="placeholder col-2" />
					</div>
					<h2 className="h5 mt-1 mb-1">
						<span className="placeholder col-6" />
					</h2>
					<p className="mb-0">
						{lines.map((width, line) => (
							<span key={line} className={`placeholder ${width}`} />
						))}
					</p>
				</div>
			</div>
			<div className="card-footer d-flex justify-content-between align-items-center gap-2 placeholder-glow">
				<span className="placeholder col-4" />
				<span
					className="btn btn-sm btn-secondary disabled placeholder"
					style={{ width: "6rem" }}
				/>
			</div>
		</div>
	);
};

export const CommentFeedSkeleton = ({ count = 10 }) => {
	return (
		<>
			<span className="visually-hidden" role="status">
				Loading comments...
			</span>
			{range(count).map((index) => (
				<CommentCardSkeleton
					key={index}
					lines={EXCERPT_WIDTHS[index % EXCERPT_WIDTHS.length]}
				/>
			))}
		</>
	);
};

export const CommentArticleSkeleton = () => {
	return (
		<>
			<span className="visually-hidden" role="status">
				Loading comment...
			</span>
			<div className="card mb-4" aria-hidden="true">
				<div className="card-body placeholder-glow">
					<div className="d-flex align-items-center gap-3 mb-3">
						<span
							className="placeholder rounded-circle flex-shrink-0"
							style={{ width: 56, height: 56 }}
						/>
						<div className="flex-grow-1">
							<div className="d-flex align-items-center gap-2">
								<span className="placeholder col-3" />
								<span
									className="placeholder rounded-pill"
									style={{ width: "4.5rem" }}
								/>
							</div>
							<small className="d-block">
								<span className="placeholder col-4" />
							</small>
						</div>
					</div>
					{ARTICLE_PARAGRAPHS.map((lines, paragraph) => (
						<p key={paragraph} className="mb-2">
							{lines.map((width, line) => (
								<span key={line} className={`placeholder ${width}`} />
							))}
						</p>
					))}
				</div>
				<div className="card-footer d-flex align-items-center gap-2 placeholder-glow">
					<span
						className="btn btn-secondary btn-sm disabled placeholder"
						style={{ width: "10.5rem" }}
					/>
					<span
						className="btn btn-secondary btn-sm disabled placeholder ms-auto"
						style={{ width: "4.5rem" }}
					/>
					<span
						className="btn btn-secondary btn-sm disabled placeholder"
						style={{ width: "4.5rem" }}
					/>
				</div>
			</div>
		</>
	);
};
