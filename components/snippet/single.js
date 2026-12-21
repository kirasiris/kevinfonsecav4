"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import LocalDate from "@/components/global/localdate";
import ParseHtml from "@/layout/parseHtml";
import {
	PEN_PANES,
	PEN_SANDBOX,
	penCode,
	penDocument,
	penIsEmpty,
} from "@/helpers/snippetpen";

const PRELOAD_MARGIN = "200px";

const initialsOf = (name = "") =>
	name
		.split(" ")
		.filter(Boolean)
		.slice(0, 2)
		.map((word) => word[0].toUpperCase())
		.join("") || "?";

const Single = ({ object = {}, fullWidth = false }) => {
	const containerRef = useRef(null);
	const [visible, setVisible] = useState(false);

	const title = object?.title || "Untitled";
	const href = `/snippet/${object?._id}/${object?.slug}`;
	const author = object?.user?.name || "Anonymous";
	const avatar = object?.user?.files?.avatar?.location?.secure_location || "";

	const code = useMemo(() => penCode(object), [object]);
	const doc = useMemo(() => penDocument({ title, ...code }), [title, code]);
	const languages = PEN_PANES.filter(
		(pane) => (code[pane.id] || "").trim() !== "",
	);

	useEffect(() => {
		const node = containerRef.current;
		if (!node || visible) return;
		if (typeof IntersectionObserver !== "function") {
			setVisible(true);
			return;
		}
		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) setVisible(true);
			},
			{ rootMargin: PRELOAD_MARGIN },
		);
		observer.observe(node);
		return () => observer.disconnect();
	}, [visible]);

	return (
		<article className={fullWidth ? "col-12" : "col"}>
			<div className="pen-card h-100">
				<div
					ref={containerRef}
					className={`pen-card-preview${fullWidth ? " pen-card-preview--tall" : ""}`}
				>
					{visible && !penIsEmpty(code) ? (
						<iframe
							className="pen-card-frame"
							srcDoc={doc}
							sandbox={PEN_SANDBOX}
							title={`${title} preview`}
							loading="lazy"
							tabIndex={-1}
						/>
					) : (
						<span className="pen-card-placeholder">
							{penIsEmpty(code) ? "No code yet" : ""}
						</span>
					)}
				</div>
				<div className="pen-card-body">
					<h2 className="h6 mb-1 text-break">
						<Link href={href} className="pen-card-link stretched-link">
							{title}
						</Link>
					</h2>
					{typeof object?.text === "string" && object.text.trim() !== "" && (
						<ParseHtml text={object.text} classList="pen-card-text" />
					)}
					<div className="pen-card-footer">
						{avatar !== "" ? (
							<Image
								src={avatar}
								alt=""
								width={24}
								height={24}
								className="rounded-circle object-fit-cover flex-shrink-0"
							/>
						) : (
							<span aria-hidden className="pen-card-initials">
								{initialsOf(author)}
							</span>
						)}
						<span className="text-truncate">{author}</span>
						<span className="ms-auto d-inline-flex align-items-center gap-2">
							{languages.map((pane) => (
								<span
									key={pane.id}
									className="d-inline-flex align-items-center gap-1"
								>
									<span
										aria-hidden
										className="pen-dot"
										style={{ backgroundColor: pane.color }}
									/>
									<span className="visually-hidden">Includes </span>
									{pane.label}
								</span>
							))}
							<LocalDate value={object.createdAt} />
						</span>
					</div>
				</div>
				{object?.featured && (
					<span className="pen-card-badge">
						<i aria-hidden className="fa-solid fa-star me-1" />
						Featured
					</span>
				)}
			</div>
		</article>
	);
};

export default Single;
