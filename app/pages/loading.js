"use client";
import { usePathname } from "next/navigation";
import { PublicReadPageSkeleton } from "@/components/global/publicskeletons";

const Loading = () => {
	const [section] = (usePathname() || "").split("/").filter(Boolean);

	if (section !== "pages") return <>Loading pages...</>;

	return <PublicReadPageSkeleton sidebar={false} column="col-lg-8" />;
};

export default Loading;
