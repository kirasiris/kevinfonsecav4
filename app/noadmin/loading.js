"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { AdminDashboardSkeleton } from "@/components/noadmin/dashboard/skeletons";
import { BacklogReadSkeleton } from "@/components/noadmin/backlogs/skeletons";
import { FflPageSkeleton } from "@/components/noadmin/ffls/skeletons";
import {
	FileManagerPageSkeleton,
	MediaReadSkeleton,
	ThemeReadSkeleton,
} from "@/components/global/filemanagerskeletons";
import {
	FormSkeleton,
	ListPageSkeleton,
	NOADMIN_SECTIONS,
	ReadSkeleton,
} from "@/components/noadmin/skeletons";

const PLAIN_FORMS = ["newpassword", "nfaprofilepicture"];

const MEDIA_READS = { animes: "chapters", cdalbums: "songs", movies: "videos" };

const Loading = () => {
	const pathname = usePathname();
	const searchParams = useSearchParams();

	const [root, section, ...rest] = pathname.split("/").filter(Boolean);
	const rows = searchParams.get("limit") ?? 10;
	const config = NOADMIN_SECTIONS[section];

	if (root !== "noadmin") return <>Loading admin dashboard...</>;
	if (!section) return <AdminDashboardSkeleton />;

	if (section === "ffls") return <FflPageSkeleton />;
	if (section === "files") {
		if (rest.includes("update")) return <FormSkeleton variant="plain" />;
		return (
			<FileManagerPageSkeleton
				manager="files"
				rows={searchParams.get("limit") ?? 32}
			/>
		);
	}
	if (rest[0] === "read" && MEDIA_READS[section])
		return <MediaReadSkeleton manager={MEDIA_READS[section]} rows={rows} />;
	if (rest[0] === "read" && section === "themes") return <ThemeReadSkeleton />;
	if (rest[0] === "read" && section === "backlogs")
		return <BacklogReadSkeleton />;

	if (!config) return <>Loading admin dashboard...</>;

	if (rest[0] === "categories")
		return <ListPageSkeleton section={section} rows={rows} categories />;

	if (rest.includes("create") || rest.includes("update")) {
		if (config.formColumn)
			return <ListPageSkeleton section={section} rows={rows} />;
		if (rest.some((part) => PLAIN_FORMS.includes(part)))
			return <FormSkeleton variant="plain" />;
		return <FormSkeleton variant={config.form ?? "editor"} />;
	}

	if (rest[0] === "read")
		return <ReadSkeleton variant={config.read ?? "article"} rows={rows} />;
	if (rest.includes("read")) return <ReadSkeleton variant="article" />;

	return <ListPageSkeleton section={section} rows={rows} />;
};

export default Loading;
