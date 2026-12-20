"use client";
import NumericPagination from "@/layout/numericpagination";
import NothingFoundAlert from "@/layout/nothingfoundalert";
import { useResolved } from "@/helpers/useresolved";

export const StreamedFeatured = ({ value, children }) => {
	const res = useResolved(value);
	if (!(res?.data?.length > 0)) return null;
	return children(res.data);
};

export const StreamedPage = ({
	value,
	searchParams = {},
	empty = <NothingFoundAlert />,
	children,
}) => {
	const res = useResolved(value);
	if (!(res?.data?.length > 0)) return empty;

	return (
		<>
			{children(res.data, res)}
			<NumericPagination
				totalPages={
					res?.pagination?.totalpages ||
					Math.ceil(res.data.length / searchParams.limit)
				}
				searchParams={searchParams}
				siblings={1}
			/>
		</>
	);
};
