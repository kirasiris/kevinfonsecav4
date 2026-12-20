"use client";
import { Suspense, useSyncExternalStore } from "react";
import Single from "./single";
import {
	ChangelogSkeleton,
	skeletonCountOf,
} from "@/components/global/publicskeletons";
import { StreamedPage } from "@/components/global/streamedlist";

const subscribe = () => () => {};

const useDisplayTimeZone = () =>
	useSyncExternalStore(
		subscribe,
		() => undefined,
		() => "UTC",
	);

const monthOf = (value, timeZone) => {
	const date = new Date(value);
	return Number.isNaN(date.getTime())
		? "Undated"
		: date.toLocaleDateString("en-US", {
				month: "long",
				year: "numeric",
				timeZone,
			});
};

const groupByMonth = (rows, timeZone) => {
	const months = new Map();
	for (const row of rows) {
		const month = monthOf(row.createdAt, timeZone);
		if (!months.has(month)) months.set(month, []);
		months.get(month).push(row);
	}
	return [...months];
};

const Months = ({ changelogs = [] }) => {
	const timeZone = useDisplayTimeZone();

	return (
		<div className="card overflow-hidden mb-4">
			{groupByMonth(changelogs, timeZone).map(([month, entries], index) => (
				<div key={month}>
					<h2
						className={`card-header rounded-0 mb-0 px-3 py-2 border-bottom text-uppercase fw-semibold${index > 0 ? " border-top" : ""}`}
						style={{
							fontSize: "0.75rem",
							letterSpacing: "0.08em",
						}}
					>
						{month}
					</h2>
					<ol className="list-group list-group-flush">
						{entries.map((changelog) => (
							<Single
								key={changelog._id}
								object={changelog}
								timeZone={timeZone}
							/>
						))}
					</ol>
				</div>
			))}
		</div>
	);
};

const List = ({ objects = [], searchParams = {} }) => {
	return (
		<section className="py-5">
			<div className="container">
				<Suspense
					fallback={
						<ChangelogSkeleton count={skeletonCountOf(searchParams.limit)} />
					}
				>
					<StreamedPage value={objects} searchParams={searchParams}>
						{(data) => <Months changelogs={data} />}
					</StreamedPage>
				</Suspense>
			</div>
		</section>
	);
};

export default List;
