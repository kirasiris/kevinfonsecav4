import { HeaderSkeleton } from "@/components/blog/skeletons";
import {
	CardSkeleton,
	ChartSkeleton,
	ListSkeleton,
	PanelSkeleton,
} from "@/components/noadmin/dashboard/skeletons";

const CARD_COUNT = 9;

export const BusinessDashboardSkeleton = () => {
	return (
		<div className="container-fluid px-0">
			<span className="visually-hidden" role="status">
				Loading NFA business dashboard...
			</span>
			<HeaderSkeleton />
			<div className="row">
				{Array.from({ length: CARD_COUNT }, (_, index) => (
					<CardSkeleton
						key={index}
						colClass="col-md-6 col-xl-4"
						textClass="display-4"
					/>
				))}
			</div>
			<div className="row">
				<PanelSkeleton colClasses="col-lg-8">
					<ChartSkeleton variant="bars" height={300} />
				</PanelSkeleton>
				<PanelSkeleton colClasses="col-lg-4">
					<ChartSkeleton variant="ring" height={300} />
				</PanelSkeleton>
			</div>
			<div className="row">
				<PanelSkeleton colClasses="col-lg-8">
					<ListSkeleton rows={6} />
				</PanelSkeleton>
				<PanelSkeleton colClasses="col-lg-4">
					<ListSkeleton rows={6} />
				</PanelSkeleton>
			</div>
			<div className="row">
				<PanelSkeleton colClasses="col-lg-6">
					<ListSkeleton rows={6} />
				</PanelSkeleton>
				<PanelSkeleton colClasses="col-lg-6">
					<ListSkeleton rows={6} />
				</PanelSkeleton>
			</div>
		</div>
	);
};
