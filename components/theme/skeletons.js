const range = (count) => Array.from({ length: count }, (_, index) => index);

export const ThemeCardSkeleton = () => {
	return (
		<div className="col-lg-4 mb-4" aria-hidden="true">
			<div className="img-thumbnail placeholder-glow">
				<span
					className="placeholder d-block w-100 rounded"
					style={{ aspectRatio: "4 / 3" }}
				/>
			</div>
		</div>
	);
};

export const ThemeGridSkeleton = ({ count = 6 }) => {
	return (
		<>
			<span className="visually-hidden" role="status">
				Loading themes...
			</span>
			{range(count).map((index) => (
				<ThemeCardSkeleton key={index} />
			))}
		</>
	);
};
