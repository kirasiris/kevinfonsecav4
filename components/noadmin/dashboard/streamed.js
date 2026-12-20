// Server components: import these from server pages only. `data` is a promise
// or an object of promises; `children`, `text` and `subtext` are functions that
// receive it resolved.
import { Suspense } from "react";
import DynamicCard from "@/components/noadmin/dynamiccard";
import Panel from "@/components/noadmin/dashboard/panel";
import {
	StatSkeleton,
	SubtextSkeleton,
} from "@/components/noadmin/dashboard/skeletons";

const resolveAll = async (data) => {
	if (typeof data?.then === "function") return data;
	const entries = await Promise.all(
		Object.entries(data).map(async ([key, value]) => [key, await value]),
	);
	return Object.fromEntries(entries);
};

const Await = async ({ data, children }) => children(await resolveAll(data));

export const Streamed = ({ data, fallback = null, children }) => {
	return (
		<Suspense fallback={fallback}>
			<Await data={data}>{children}</Await>
		</Suspense>
	);
};

export const StreamedCard = ({ data, text, subtext, ...card }) => {
	return (
		<DynamicCard
			{...card}
			text={
				<Streamed data={data} fallback={<StatSkeleton />}>
					{text}
				</Streamed>
			}
			subtext={
				subtext && (
					<Streamed data={data} fallback={<SubtextSkeleton />}>
						{subtext}
					</Streamed>
				)
			}
		/>
	);
};

export const StreamedPanel = ({ data, fallback, children, ...panel }) => {
	return (
		<Panel {...panel}>
			<Streamed data={data} fallback={fallback}>
				{children}
			</Streamed>
		</Panel>
	);
};
