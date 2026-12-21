"use client";
import { useEffect, useId, useMemo, useState } from "react";
import Link from "next/link";
import CodeMirror from "@uiw/react-codemirror";
import { javascript } from "@codemirror/lang-javascript";
import { html as htmlLanguage } from "@codemirror/lang-html";
import { css as cssLanguage } from "@codemirror/lang-css";
import { vscodeDark } from "@uiw/codemirror-theme-vscode";
import LocalDate from "@/components/global/localdate";
import {
	PEN_PANES,
	PEN_SANDBOX,
	penCode,
	penDocument,
	penIsEmpty,
} from "@/helpers/snippetpen";

const WRITE_DELAY_MS = 300;
const COPIED_DELAY_MS = 1600;

const EXTENSIONS = {
	html: [htmlLanguage()],
	css: [cssLanguage()],
	js: [javascript({ jsx: true })],
};

const LAYOUTS = [
	{ id: "rows", label: "Editors on top", icon: "fa-solid fa-table-columns" },
	{
		id: "columns",
		label: "Editors on the left",
		icon: "fa-solid fa-table-cells-large",
	},
];

const Pen = ({
	object = {},
	title = "Untitled",
	editorHeight = "220px",
	resultHeight = "26rem",
	full = false,
}) => {
	const baseId = useId();
	const initial = useMemo(() => penCode(object), [object]);
	const [code, setCode] = useState(initial);
	const [open, setOpen] = useState({ html: true, css: true, js: true });
	const [layout, setLayout] = useState("rows");
	const [copied, setCopied] = useState("");
	const [doc, setDoc] = useState(() => penDocument({ title, ...initial }));

	const openPanes = PEN_PANES.filter((pane) => open[pane.id]);
	const edited = PEN_PANES.some((pane) => code[pane.id] !== initial[pane.id]);

	useEffect(() => {
		const timer = setTimeout(
			() => setDoc(penDocument({ title, ...code })),
			WRITE_DELAY_MS,
		);
		return () => clearTimeout(timer);
	}, [title, code]);

	useEffect(() => {
		if (copied === "") return;
		const timer = setTimeout(() => setCopied(""), COPIED_DELAY_MS);
		return () => clearTimeout(timer);
	}, [copied]);

	const togglePane = (id) =>
		setOpen((current) => {
			const next = { ...current, [id]: !current[id] };
			return PEN_PANES.some((pane) => next[pane.id]) ? next : current;
		});

	const copyPane = async (id) => {
		try {
			await navigator.clipboard.writeText(code[id] || "");
			setCopied(id);
		} catch {
			setCopied("");
		}
	};

	if (penIsEmpty(initial)) {
		return (
			<div className="alert alert-secondary mb-0" role="alert">
				This&nbsp;pen&nbsp;has&nbsp;no&nbsp;code&nbsp;yet
			</div>
		);
	}

	if (full) {
		return (
			<div className="pen pen--full">
				<div className="pen-bar">
					<div className="me-auto">
						<h2 className="pen-title text-break">{title}</h2>
						<p className="pen-meta mb-0">
							{object?.user?.name ? `By ${object.user.name}` : "Anonymous"}
						</p>
					</div>
					{object?._id && (
						<Link
							href={`/snippet/${object._id}/${object.slug}`}
							className="pen-btn"
						>
							<i aria-hidden className="fa-solid fa-code me-1" />
							Open&nbsp;the&nbsp;code
						</Link>
					)}
				</div>
				<div className="pen-result">
					<iframe
						className="pen-frame"
						style={{ height: resultHeight }}
						srcDoc={doc}
						sandbox={PEN_SANDBOX}
						title={`${title} result`}
					/>
				</div>
			</div>
		);
	}

	return (
		<div className={`pen pen--${layout}`}>
			<div className="pen-bar">
				<div className="me-auto">
					<h2 className="pen-title text-break">{title}</h2>
					<p className="pen-meta mb-0">
						{object?.user?.name ? `By ${object.user.name}` : "Anonymous"}
						{object?.createdAt && (
							<>
								{" - "}
								<LocalDate value={object.createdAt} />
							</>
						)}
					</p>
				</div>
				<div
					className="btn-group btn-group-sm"
					role="group"
					aria-label="Visible editors"
				>
					{PEN_PANES.map((pane) => (
						<button
							key={pane.id}
							type="button"
							className={`pen-btn${open[pane.id] ? " active" : ""}`}
							onClick={() => togglePane(pane.id)}
							aria-pressed={open[pane.id]}
						>
							<span
								aria-hidden
								className="pen-dot"
								style={{ backgroundColor: pane.color }}
							/>
							{pane.label}
						</button>
					))}
				</div>
				<div
					className="btn-group btn-group-sm"
					role="group"
					aria-label="Layout"
				>
					{LAYOUTS.map((option) => (
						<button
							key={option.id}
							type="button"
							className={`pen-btn${layout === option.id ? " active" : ""}`}
							onClick={() => setLayout(option.id)}
							aria-pressed={layout === option.id}
							title={option.label}
						>
							<i aria-hidden className={option.icon} />
							<span className="visually-hidden">{option.label}</span>
						</button>
					))}
				</div>
				{edited && (
					<button
						type="button"
						className="pen-btn"
						onClick={() => setCode(initial)}
					>
						<i aria-hidden className="fa-solid fa-rotate-left me-1" />
						Reset
					</button>
				)}
				{object?._id && (
					<Link
						href={`/snippet/full/${object._id}/${object.slug}`}
						className="pen-btn"
						target="_blank"
						rel="noreferrer noopener"
					>
						<i aria-hidden className="fa-solid fa-up-right-from-square me-1" />
						Full&nbsp;page
					</Link>
				)}
			</div>
			<div className="pen-body">
				<div
					className="pen-editors"
					style={{ "--pen-cols": openPanes.length || 1 }}
				>
					{openPanes.map((pane) => (
						<section
							key={pane.id}
							className="pen-pane"
							aria-labelledby={`${baseId}-${pane.id}`}
						>
							<header className="pen-pane-header">
								<span
									aria-hidden
									className="pen-dot"
									style={{ backgroundColor: pane.color }}
								/>
								<span id={`${baseId}-${pane.id}`}>{pane.label}</span>
								<button
									type="button"
									className="pen-btn ms-auto"
									onClick={() => copyPane(pane.id)}
								>
									{copied === pane.id ? "Copied" : "Copy"}
									<span className="visually-hidden"> {pane.label}</span>
								</button>
							</header>
							<CodeMirror
								value={code[pane.id]}
								height={editorHeight}
								theme={vscodeDark}
								extensions={EXTENSIONS[pane.id]}
								onChange={(value) =>
									setCode((current) => ({ ...current, [pane.id]: value }))
								}
								basicSetup={{ highlightActiveLine: false }}
								aria-labelledby={`${baseId}-${pane.id}`}
							/>
						</section>
					))}
				</div>
				<div className="pen-result">
					<iframe
						className="pen-frame"
						style={{
							height: layout === "columns" ? "100%" : resultHeight,
							minHeight: resultHeight,
						}}
						srcDoc={doc}
						sandbox={PEN_SANDBOX}
						title={`${title} result`}
						loading="lazy"
					/>
				</div>
			</div>
		</div>
	);
};

export default Pen;
