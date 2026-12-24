"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import LocalDate from "@/components/global/localdate";
import InvoiceDocument from "@/components/nfabusiness/invoices/document";
import SendInvoiceModal from "@/components/nfabusiness/invoices/sendmodal";
import { isFailure, safeFetch } from "@/helpers/filemanagerhelpers";
import { actionMessage } from "@/components/global/actionfeedback";

const Detail = ({ object = {} }) => {
	const router = useRouter();

	const [invoice, setInvoice] = useState(object);
	const [voiding, setVoiding] = useState(false);

	const id = invoice?._id;
	const isVoid = invoice?.status === "void";
	const deliveries = Array.isArray(invoice?.emails) ? invoice.emails : [];

	// The read page is a single invoice, so an action keeps what the API
	// returns instead of asking for the row again. The populated buyer the
	// page was given survives, since the update only sends back an id
	const keepPopulated = (res) =>
		setInvoice((prev) => ({
			...prev,
			...(res?.data || {}),
			user: prev.user,
			order: prev.order,
		}));

	const send = async (item, body) => {
		const res = await safeFetch(
			`/noadmin/stripe/invoices/${item?._id}/sendit`,
			"PUT",
			"no-cache",
			body,
		);
		if (isFailure(res)) return res;
		keepPopulated(res);
		return res;
	};

	const voidIt = async () => {
		if (voiding) return;
		setVoiding(true);
		const res = await safeFetch(
			`/noadmin/stripe/invoices/${id}/voidit`,
			"PUT",
			"no-cache",
		);
		setVoiding(false);
		if (isFailure(res)) {
			toast.error(actionMessage(res, "Could not void this invoice"));
			return res;
		}
		toast.success("Invoice voided");
		keepPopulated(res);
		router.refresh();
		return res;
	};

	return (
		<>
			<div className="card rounded-0 mb-3">
				<div className="card-header d-flex flex-wrap gap-2 justify-content-between align-items-center">
					<span>
						Invoice&nbsp;<strong>{invoice?.invoiceNumber}</strong>
					</span>
					<span>
						{invoice?.user?._id ? (
							<Link
								href={`/noadmin/users/update/${invoice.user._id}`}
								className="btn btn-link btn-sm"
							>
								{invoice.user.username || invoice.user.name}
							</Link>
						) : (
							<span className="badge bg-secondary me-1">guest</span>
						)}
						{invoice?.order && (
							<Link
								href={`/nfabusiness/orders/read/${
									invoice.order?._id || invoice.order
								}`}
								className="btn btn-link btn-sm"
							>
								The order
							</Link>
						)}
					</span>
				</div>
				<div className="card-body">
					<InvoiceDocument object={invoice} />
				</div>
				<div className="card-footer d-flex flex-wrap gap-2">
					<SendInvoiceModal
						object={invoice}
						as="button"
						size="sm"
						classStr=""
						disabled={isVoid}
						action={send}
						onSettled={() => {
							toast.success("Invoice sent");
							router.refresh();
						}}
					/>
					<button
						type="button"
						className="btn btn-outline-secondary btn-sm"
						disabled={isVoid || voiding}
						onClick={voidIt}
					>
						{voiding ? <>Voiding&hellip;</> : <>Void&nbsp;It</>}
					</button>
				</div>
			</div>

			<div className="card rounded-0">
				<div className="card-header">Deliveries</div>
				{deliveries.length > 0 ? (
					<ul className="list-group list-group-flush">
						{[...deliveries].reverse().map((delivery, index) => (
							<li
								key={`${delivery?.sentAt || index}-${delivery?.to}`}
								className="list-group-item d-flex justify-content-between gap-3"
							>
								<span>
									{delivery?.to}
									<span className="text-body-secondary d-block small">
										<LocalDate value={delivery?.sentAt} />
										{delivery?.note && <>&nbsp;&middot;&nbsp;{delivery.note}</>}
										{delivery?.error && (
											<>&nbsp;&middot;&nbsp;{delivery.error}</>
										)}
									</span>
								</span>
								<span
									className={`badge align-self-start ${
										delivery?.status === "failed" ? "bg-danger" : "bg-success"
									}`}
								>
									{delivery?.status}
								</span>
							</li>
						))}
					</ul>
				) : (
					<div className="card-body text-body-secondary">
						This invoice has not been emailed yet.
					</div>
				)}
			</div>
		</>
	);
};

export default Detail;
