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

const STATUSES = {
	published: { text: "Published", tone: "success" },
	draft: { text: "Draft", tone: "warning" },
	trash: { text: "Trash", tone: "danger" },
};

async function getNewsletterEmail(id) {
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

const parseRecipients = (list) =>
	(Array.isArray(list) ? list : [])
		.map((entry) => {
			const [name = "", email = ""] = String(entry).split("|");
			return {
				name: he.decode(name).trim(),
				email: email.trim().toLowerCase(),
			};
		})
		.filter((recipient) => recipient.name || recipient.email);

const DeliveryCard = ({ newsletteremail, status, recipientCount }) => (
	<section className="card" aria-labelledby="delivery-card-title">
		<div className="card-header bg-transparent py-3">
			<h2 id="delivery-card-title" className="h6 mb-0">
				Delivery
			</h2>
		</div>
		<div className="card-body">
			<dl className="row small gy-2 mb-0">
				<dt className="col-5 fw-normal text-body-secondary">Status</dt>
				<dd className="col-7 mb-0">
					<span
						className={`badge rounded-pill bg-${status.tone}-subtle text-${status.tone}-emphasis border border-${status.tone}-subtle`}
					>
						{status.text}
					</span>
				</dd>

				<dt className="col-5 fw-normal text-body-secondary">Created</dt>
				<dd className="col-7 mb-0">
					<EmailDate value={newsletteremail.createdAt} />
				</dd>

				<dt className="col-5 fw-normal text-body-secondary">Last updated</dt>
				<dd className="col-7 mb-0">
					<EmailDate value={newsletteremail.updatedAt} />
				</dd>

				<dt className="col-5 fw-normal text-body-secondary">Recipients</dt>
				<dd className="col-7 mb-0">{recipientCount}</dd>
			</dl>

			{newsletteremail.status === "draft" && (
				<p className="small text-body-secondary border-top pt-3 mt-3 mb-0">
					Drafts are not emailed to anyone.
				</p>
			)}
		</div>
	</section>
);

const RecipientsCard = ({ recipients }) => (
	<section className="card" aria-labelledby="recipients-card-title">
		<div className="card-header bg-transparent d-flex align-items-center justify-content-between gap-2 py-3">
			<h2 id="recipients-card-title" className="h6 mb-0">
				Recipients
			</h2>
			<span className="badge rounded-pill bg-secondary-subtle text-secondary-emphasis">
				{recipients.length}
			</span>
		</div>

		{recipients.length > 0 ? (
			<ul
				className="list-group list-group-flush overflow-auto"
				style={{ maxHeight: "24rem" }}
				tabIndex={0}
				aria-labelledby="recipients-card-title"
			>
				{recipients.map((recipient, index) => (
					<li
						key={`${recipient.email}-${index}`}
						className="list-group-item d-flex align-items-center gap-2 py-2"
					>
						<EmailAvatar name={recipient.name || recipient.email} size={32} />
						<span style={{ minWidth: 0 }}>
							<span className="d-block small fw-semibold text-truncate">
								{recipient.name || recipient.email}
							</span>
							{recipient.name && (
								<span className="d-block small text-body-secondary text-truncate">
									{recipient.email}
								</span>
							)}
						</span>
					</li>
				))}
			</ul>
		) : (
			<div className="card-body small text-body-secondary">
				This newsletter has no recipients.
			</div>
		)}
	</section>
);

const ReadNewsletterEmail = async ({ params }) => {
	const { id } = await params;
	// The id is interpolated into an API path sent with the admin's token.
	if (!OBJECT_ID.test(id)) notFound();

	const [newsletteremail, replies, token, auth] = await Promise.all([
		getNewsletterEmail(id),
		getReplies(id),
		getAuthTokenOnServer(),
		getUserOnServer(),
	]);

	if (newsletteremail.postType !== "newsletter") {
		redirect(`/noadmin/contactemails/read/${id}`);
	}

	const subject =
		he.decode(String(newsletteremail.subject || "")).trim() ||
		"Untitled newsletter";
	const status = STATUSES[newsletteremail.status] ?? {
		text: newsletteremail.status || "Unknown",
		tone: "secondary",
	};
	const recipients = parseRecipients(newsletteremail.recipients);

	return (
		<div className="container-fluid px-0">
			<div className="row g-3 g-xl-4 align-items-start">
				<div className="col-xl-8 col-xxl-9">
					<EmailBox
						key={newsletteremail._id}
						email={newsletteremail}
						replies={replies.rows}
						repliesError={replies.error}
						auth={auth}
						token={token}
						heading={subject}
						labels={[{ text: "Newsletter", tone: "info" }, status]}
						displayComposer={false}
					/>
				</div>
				<div className="col-xl-4 col-xxl-3 d-flex flex-column gap-3">
					<DeliveryCard
						newsletteremail={newsletteremail}
						status={status}
						recipientCount={recipients.length}
					/>
					<RecipientsCard recipients={recipients} />
				</div>
			</div>
		</div>
	);
};

export default ReadNewsletterEmail;
