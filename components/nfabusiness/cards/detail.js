"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import LocalDate from "@/components/global/localdate";
import DeleteModal from "@/components/global/deletemodal";
import { isFailure, safeFetch } from "@/helpers/filemanagerhelpers";
import { actionMessage } from "@/components/global/actionfeedback";

/**
 * What one buyer has on file.
 *
 * Worth being clear about what this page is and is not: nothing in this
 * system has ever held a card number, and there is no form here that takes
 * one. Stripe is the only place a card exists, and all it hands back is the
 * brand, the last four digits and the expiry, which is what you see below.
 * That is deliberate rather than a gap. Holding card numbers would put this
 * business in PCI scope for no gain, and a buyer adding a card does it
 * against Stripe directly from their own browser.
 *
 * So the only thing the shop can do from here is take a card off file, and
 * even that is refused while a live lease is being charged to it
 */
const Detail = ({ object = {}, holder = {} }) => {
	const router = useRouter();

	const [cards, setCards] = useState(
		Array.isArray(object?.data) ? object.data : [],
	);

	const defaultPaymentMethodId = object?.defaultPaymentMethodId;

	const removeCard = async (cardId) => {
		const res = await safeFetch(
			`/noadmin/stripe/paymentmethods/${holder?._id}/${cardId}`,
			"DELETE",
			"no-cache",
		);
		if (isFailure(res)) return res;
		return res;
	};

	const onRemoved = (cardId) => (res) => {
		if (isFailure(res)) {
			toast.error(actionMessage(res, "Could not take that card off file"));
			return;
		}
		toast.success("Card taken off file");
		setCards((prev) => prev.filter((card) => card.id !== cardId));
		router.refresh();
	};

	return (
		<div className="card rounded-0">
			<div className="card-header d-flex flex-wrap gap-2 justify-content-between align-items-center">
				<span>
					Cards on file for&nbsp;
					<strong>{holder?.username || holder?.name}</strong>
					<span className="text-body-secondary">
						&nbsp;&middot;&nbsp;{holder?.email}
					</span>
				</span>
				{holder?._id && (
					<Link
						href={`/noadmin/users/update/${holder._id}`}
						className="btn btn-link btn-sm"
					>
						The user
					</Link>
				)}
			</div>
			{cards.length > 0 ? (
				<ul className="list-group list-group-flush">
					{cards.map((card) => (
						<li
							key={card.id}
							className="list-group-item d-flex flex-wrap justify-content-between align-items-center gap-3"
						>
							<span>
								<strong className="text-capitalize">{card.brand}</strong>
								&nbsp;&middot;&middot;&middot;&middot;&nbsp;{card.last4}
								<span className="text-body-secondary d-block small">
									Expires&nbsp;
									{`${card.expMonth}`.padStart(2, "0")}/{card.expYear}
									{card.funding && <>&nbsp;&middot;&nbsp;{card.funding}</>}
									{card.addedAt && (
										<>
											&nbsp;&middot;&nbsp;added&nbsp;
											<LocalDate value={card.addedAt} />
										</>
									)}
								</span>
								{card.leases?.length > 0 && (
									<span className="badge bg-info text-dark mt-1">
										Pays for&nbsp;
										{card.leases.map((lease) => lease.title).join(", ")}
									</span>
								)}
							</span>
							<span className="d-flex align-items-center gap-2">
								{card.id === defaultPaymentMethodId && (
									<span className="badge bg-success">default</span>
								)}
								<DeleteModal
									id={card.id}
									location="cards"
									as="button"
									size="sm"
									classStr="btn-outline-danger"
									itemTitle={`the ${card.brand} ending in ${card.last4}`}
									disabled={card.leases?.length > 0}
									allowForce={false}
									action={() => removeCard(card.id)}
									onDeleted={onRemoved(card.id)}
								/>
							</span>
						</li>
					))}
				</ul>
			) : (
				<div className="card-body text-body-secondary">
					This buyer has no cards saved with Stripe.
				</div>
			)}
			<div className="card-footer text-body-secondary small">
				Card numbers are held by Stripe, never here. A buyer adds one from their
				own account page, and rent is charged against whichever one they picked.
			</div>
		</div>
	);
};

export default Detail;
