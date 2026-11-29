import { notFound, redirect } from "next/navigation";
import he from "he";
import {
	fetchurl,
	getAuthTokenOnServer,
	getUserOnServer,
} from "@/helpers/setTokenOnServer";
import EmailBox, {
	EmailAvatar,
	EmailDate,
} from "@/components/noadmin/emailbox";

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;
const EMAIL_ADDRESS = /^[^\s@|<>]+@[^\s@|<>]+\.[^\s@|<>]+$/;
const PLACEHOLDER_IP = "127.0.0.1";

const SUBJECT_LABELS = {
	none: "General inquiry",
	suggestion: "Suggestion",
	bug: "Bug report",
	review: "Review",
	greetings: "Greetings",
	"nfa-transfer": "NFA transfer",
	"software-development": "Software development",
};

const SOURCE_LABELS = {
	contact: "Contact form",
	service: "Service request",
};

async function getContactEmail(id) {
	const res = await fetchurl(`/global/contactemails/${id}`, "GET", "no-cache");
	if (!res?.success || !res?.data) notFound();
	return res.data;
}

async function getReplies(id) {
	const res = await fetchurl(
		`/global/contactemails?parentId=${id}&decrypt=true&sort=createdAt&limit=1000`,
		"GET",
		"no-cache",
	);

	if (res?.success) return { rows: res.data ?? [], error: null };
	if (res?.status === "fail" && /does not exists?/i.test(res?.message ?? "")) {
		return { rows: [], error: null };
	}
	return {
		rows: [],
		error: { message: res?.message || "The API did not answer." },
	};
}

const SenderCard = ({ email, category, source, replyCount }) => {
	const name = he.decode(String(email.name ?? "")).trim() || "Unknown sender";
	const address = String(email.email ?? "")
		.trim()
		.toLowerCase();
	const wasUnread = email.status === "pending";
	const ipAddress =
		email.ipAddress && email.ipAddress !== PLACEHOLDER_IP
			? email.ipAddress
			: null;

	return (
		<aside className="card" aria-labelledby="sender-card-title">
			<div className="card-header bg-transparent py-3">
				<h2 id="sender-card-title" className="h6 mb-0">
					Sender
				</h2>
			</div>
			<div className="card-body">
				<div className="d-flex align-items-center gap-3 mb-4">
					<EmailAvatar name={name} size={48} />
					<div style={{ minWidth: 0 }}>
						<p className="fw-semibold mb-0 text-break">{name}</p>
						{EMAIL_ADDRESS.test(address) ? (
							<a href={`mailto:${address}`} className="small text-break">
								{address}
							</a>
						) : (
							<span className="small text-body-secondary">
								No valid email address
							</span>
						)}
					</div>
				</div>

				<dl className="row small gy-2 mb-0">
					<dt className="col-5 fw-normal text-body-secondary">Received</dt>
					<dd className="col-7 mb-0">
						<EmailDate value={email.createdAt} />
					</dd>

					<dt className="col-5 fw-normal text-body-secondary">Category</dt>
					<dd className="col-7 mb-0">{category}</dd>

					<dt className="col-5 fw-normal text-body-secondary">Source</dt>
					<dd className="col-7 mb-0">{source}</dd>

					<dt className="col-5 fw-normal text-body-secondary">Status</dt>
					<dd className="col-7 mb-0">
						{wasUnread ? (
							<span className="badge rounded-pill text-bg-primary">New</span>
						) : (
							<span className="badge rounded-pill bg-secondary-subtle text-secondary-emphasis">
								Read
							</span>
						)}
					</dd>

					{ipAddress && (
						<>
							<dt className="col-5 fw-normal text-body-secondary">
								IP address
							</dt>
							<dd className="col-7 mb-0 font-monospace text-break">
								{ipAddress}
							</dd>
						</>
					)}

					<dt className="col-5 fw-normal text-body-secondary">Replies</dt>
					<dd className="col-7 mb-0">{replyCount}</dd>
				</dl>
			</div>
		</aside>
	);
};

const ReadContactEmail = async ({ params }) => {
	const { id } = await params;
	if (!OBJECT_ID.test(id)) notFound();

	const [email, replies, token, auth] = await Promise.all([
		getContactEmail(id),
		getReplies(id),
		getAuthTokenOnServer(),
		getUserOnServer(),
	]);

	const rootId = String(email.parentId?._id ?? email.parentId ?? "");
	if (OBJECT_ID.test(rootId)) redirect(`/noadmin/contactemails/read/${rootId}`);
	if (email.postType === "newsletter") {
		redirect(`/noadmin/newsletteremails/read/${id}`);
	}

	const category =
		SUBJECT_LABELS[email.subject] ||
		he.decode(String(email.subject || "")).trim() ||
		"No subject";
	const source = SOURCE_LABELS[email.postType] || SOURCE_LABELS.contact;

	return (
		<div className="container-fluid px-0">
			<div className="row g-3 g-xl-4 align-items-start">
				<div className="col-xl-8 col-xxl-9">
					<EmailBox
						key={email._id}
						email={email}
						replies={replies.rows}
						repliesError={replies.error}
						auth={auth}
						token={token}
						heading={category}
						labels={[{ text: source, tone: "secondary" }]}
						replySubject={`Re: ${category}`}
					/>
				</div>
				<div className="col-xl-4 col-xxl-3">
					<SenderCard
						email={email}
						category={category}
						source={source}
						replyCount={replies.rows.length}
					/>
				</div>
			</div>
		</div>
	);
};

export default ReadContactEmail;
