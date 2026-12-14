"use client";
import { usePathname } from "next/navigation";
import { BusinessDashboardSkeleton } from "@/components/nfabusiness/dashboard/skeletons";

const Loading = () => {
	const pathname = usePathname();

	if (pathname !== "/nfabusiness") return <>Loading NFA business...</>;

	return <BusinessDashboardSkeleton />;
};

export default Loading;
