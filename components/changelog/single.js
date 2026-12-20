"use client";
import { useState } from "react";
import Link from "next/link";
import he from "he";
import ParseHtml from "@/layout/parseHtml";

const PROJECTS = {
	all: "All projects",
	personal: "Personal",
	armedcodellc: "Armed Code, LLC",
	"armedcodellc-entertainment": "Armed Code, LLC - Entertainment",
	"armedcodellc-smartpresentation": "Armed Code, LLC - Smart Presentation",
	"anonymous-secrets-app": "Anonymous Secrets App",
	"play-it-now-app": "Play It Now App",
};

const LABEL_TONES = { bug: "danger", enhancement: "primary" };

const chipClass = (tone) =>
	`badge rounded-pill fw-medium border bg-${tone}-subtle text-${tone}-emphasis border-${tone}-subtle`;

const TWO_LINES = {
	display: "-webkit-box",
	WebkitLineClamp: 2,
	WebkitBoxOrient: "vertical",
	overflow: "hidden",
};

const excerptOf = (html) =>
	typeof html === "string"
		? he
				.decode(html.replace(/<[^>]*>/g, " "))
				.replace(/\s+/g, " ")
				.trim()
		: "";

const dayOf = (value, timeZone) => {
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return null;
	const format = (options) =>
		date.toLocaleDateString("en-US", { ...options, timeZone });
	return {
		iso: date.toISOString(),
		day: format({ day: "2-digit" }),
		weekday: format({ weekday: "short" }),
		full: format({ dateStyle: "full" }),
	};
};

const Single = ({ object = {}, timeZone }) => {
	const [notesOpen, setNotesOpen] = useState(false);
	const id = object._id;
	const title = object.title || "Untitled";
	const day = dayOf(object.createdAt, timeZone);
	const version = String(object.version || "").replace(/^v/i, "");
	const labels = Array.isArray(object.postType) ? object.postType : [];
	const isEncrypted =
		object.text !== undefined && typeof object.text !== "string";
	const excerpt = excerptOf(object.text);

	return (
		<li
			className="list-group-item py-3"
			style={{ backgroundColor: "transparent" }}
		>
			<article className="d-flex align-items-start gap-3">
				{day && (
					<time
						dateTime={day.iso}
						className="flex-shrink-0 text-center"
						style={{ width: "2.5rem" }}
					>
						<span
							className="d-block fs-4 fw-semibold lh-1 font-monospace"
							aria-hidden="true"
						>
							{day.day}
						</span>
						<span
							className="d-block mt-1 small text-uppercase"
							aria-hidden="true"
						>
							{day.weekday}
						</span>
						<span className="visually-hidden">{day.full}</span>
					</time>
				)}
				<div className="flex-grow-1" style={{ minWidth: 0 }}>
					<div className="d-flex flex-wrap align-items-center gap-2 mb-1 small">
						{version && (
							<span className="px-1 border rounded font-monospace">
								v{version}
							</span>
						)}
						<span>
							{PROJECTS[object.project] || object.project || PROJECTS.all}
						</span>
					</div>
					<h3 className="h6 mb-2 text-break">
						<Link href={`/changelog/${id}/${object.slug || "untitled"}`}>
							{title}
						</Link>
					</h3>
					{labels.length > 0 && (
						<ul className="list-inline mb-2" aria-label="Labels">
							{labels.map((label) => (
								<li key={label} className="list-inline-item">
									<span
										className={chipClass(LABEL_TONES[label] || "secondary")}
									>
										{label}
									</span>
								</li>
							))}
						</ul>
					)}
					{isEncrypted && (
						<p className="mb-1 small fst-italic">
							These notes are encrypted or password protected.
						</p>
					)}
					{excerpt && !notesOpen && (
						<p className="mb-1 small" style={TWO_LINES}>
							{excerpt}
						</p>
					)}
					{excerpt && (
						<details onToggle={(e) => setNotesOpen(e.currentTarget.open)}>
							<summary
								className="small link-primary"
								style={{ cursor: "pointer" }}
							>
								{notesOpen ? "Hide the notes" : "Read the full notes"}
							</summary>
							{notesOpen && (
								<ParseHtml
									text={object.text}
									classList="mt-2 ps-3 border-start small"
								/>
							)}
						</details>
					)}
				</div>
			</article>
		</li>
	);
};

export default Single;
