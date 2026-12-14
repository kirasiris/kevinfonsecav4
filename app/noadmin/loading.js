"use client";
import { usePathname } from "next/navigation";
import { AdminDashboardSkeleton } from "@/components/noadmin/dashboard/skeletons";

const Loading = () => {
	const pathname = usePathname();

	if (pathname !== "/noadmin") return <>Loading admin dashboard...</>;

	return <AdminDashboardSkeleton />;
};

export default Loading;
