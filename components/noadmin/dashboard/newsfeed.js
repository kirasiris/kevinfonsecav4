"use client";
import LocalDate from "@/components/global/localdate";

const TOPIC_BADGE = {
	"Firearms law": "text-bg-danger",
	Technology: "text-bg-primary",
};

const NewsFeed = ({ items = [], unavailable = [] }) => {
	return (
		<>
			<ul className="list-group list-group-flush small">
				{items.map((item) => (
					<li key={item.link} className="list-group-item px-0">
						<div className="d-flex flex-wrap align-items-center gap-2">
							<span
								className={`badge ${
									TOPIC_BADGE[item.topic] || "text-bg-primary"
								}`}
							>
								{item.topic}
							</span>
							<span className="text-truncate">
								{item.source}
								{item.label ? ` · ${item.label}` : ""}
							</span>
							{item.publishedAt && (
								<span className="ms-auto text-nowrap">
									<LocalDate value={item.publishedAt} />
								</span>
							)}
						</div>
						<a
							href={item.link}
							className="d-block text-pretty"
							target="_blank"
							rel="noopener noreferrer nofollow"
						>
							{item.title}
							<i
								aria-hidden="true"
								className="fa-solid fa-arrow-up-right-from-square ms-2 align-middle"
							/>
							<span className="visually-hidden">(opens in a new tab)</span>
						</a>
						{item.summary && <p className="text-pretty mb-0">{item.summary}</p>}
					</li>
				))}
			</ul>
			{unavailable.length > 0 && (
				<p className="small mt-2 mb-0">
					Could not be reached this time: {unavailable.join(", ")}
				</p>
			)}
		</>
	);
};

export default NewsFeed;
