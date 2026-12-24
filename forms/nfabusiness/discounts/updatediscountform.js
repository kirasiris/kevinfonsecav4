"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { stripeCurrencyFormatter } from "befree-utilities";
import { isFailure, safeFetch } from "@/helpers/filemanagerhelpers";
import AdminSidebar from "@/components/noadmin/myfinaladminsidebar";
import FormButtons from "@/components/global/formbuttons";
import LocalDate from "@/components/global/localdate";
import {
	actionMessage,
	shakeElement,
	useIsMounted,
} from "@/components/global/actionfeedback";
import DiscountFields from "./discountfields";
import { discountBodyFrom } from "./discountbody";

const UpdateDiscountForm = ({ token = {}, auth = {}, object = {} }) => {
	const router = useRouter();
	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLeaving, startLeaving] = useTransition();
	const [error, setError] = useState("");

	const discount = object?.data || {};
	const redemptions = discount?.redemptions || [];

	const updateDiscount = async (e) => {
		e.preventDefault();
		if (submittingRef.current) return;
		const form = e.target;
		const formData = new FormData(form);

		// An update clears a date the shop emptied, so the field is always sent
		const rawFormData = discountBodyFrom(formData, { clearEmptyDates: true });

		submittingRef.current = true;
		setIsSubmitting(true);
		setError("");

		const res = await safeFetch(
			`/noadmin/stripe/discounts/${discount._id}`,
			"PUT",
			"no-cache",
			rawFormData,
			undefined,
			false,
			false,
		);

		submittingRef.current = false;
		if (!isMountedRef.current) return;
		setIsSubmitting(false);

		if (isFailure(res)) {
			setError(actionMessage(res, "Could not update the discount"));
			shakeElement(form);
			return;
		}
		toast.success(`Discount updated`);
		startLeaving(() => router.push(`/nfabusiness/discounts`));
	};

	return (
		<form
			className="row"
			onSubmit={updateDiscount}
			onReset={() => setError("")}
		>
			<div className="col">
				<DiscountFields object={discount} />
			</div>
			<div className="col-lg-3">
				<AdminSidebar
					displayCategoryField={false}
					displayAvatar={false}
					avatar={undefined}
					avatarFormat={"image"}
					status={discount?.status || "draft"}
					fullWidth={false}
					password=""
					featured={false}
					commented={false}
					embedding={false}
					category={undefined}
					categories={[]}
					multiple_categories={false}
				/>
				<br />
				<div className="card rounded-0 mb-3">
					<div className="card-header">
						Used&nbsp;{discount?.timesRedeemed || 0}&nbsp;
						{discount?.maxRedemptions > 0 && (
							<>of&nbsp;{discount.maxRedemptions}&nbsp;</>
						)}
						time{(discount?.timesRedeemed || 0) === 1 ? "" : "s"}
					</div>
					{redemptions.length > 0 ? (
						<ul className="list-group list-group-flush">
							{redemptions
								.slice(-10)
								.reverse()
								.map((redemption, index) => (
									<li
										key={`${redemption?._id || index}`}
										className="list-group-item d-flex justify-content-between gap-3"
									>
										<span>
											{redemption?.guestEmail || "An account"}
											<span className="text-body-secondary d-block small">
												<LocalDate value={redemption?.createdAt} />
											</span>
										</span>
										<span className="text-nowrap">
											-{stripeCurrencyFormatter(redemption?.amountInCents || 0)}
										</span>
									</li>
								))}
						</ul>
					) : (
						<div className="card-body text-body-secondary">
							Nobody has used this code yet.
						</div>
					)}
				</div>
				{error && (
					<div className="alert alert-danger py-2 px-3 mb-3 small" role="alert">
						{error}
					</div>
				)}
				<FormButtons pending={isSubmitting || isLeaving} />
			</div>
		</form>
	);
};

export default UpdateDiscountForm;
