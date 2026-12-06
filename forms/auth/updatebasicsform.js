"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import FormButtons from "@/components/global/formbuttons";
import { isFailure, safeFetch } from "@/helpers/filemanagerhelpers";
import { useIsMounted } from "@/components/global/filemanagerui";
import {
	actionMessage,
	shakeElement,
} from "@/components/global/actionfeedback";

const UpdateBasicsForm = ({ auth = {} }) => {
	const router = useRouter();
	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLeaving, startLeaving] = useTransition();
	const [error, setError] = useState("");

	const upgradeBasics = async (e) => {
		e.preventDefault();
		if (submittingRef.current) return;
		const form = e.target;
		const formData = new FormData(form);

		const rawFormData = {
			username: formData.get("username"),
			workstatus: formData.get("workstatus"),
			website: formData.get("website"),
			facebook: formData.get("facebook"),
			twitter: formData.get("twitter"),
			youtube: formData.get("youtube"),
			instagram: formData.get("instagram"),
			linkedIn: formData.get("linkedIn"),
			steamId: formData.get("steamId"),
			xboxId: formData.get("xboxId"),
			indeed: formData.get("indeed"),
		};

		submittingRef.current = true;
		setIsSubmitting(true);
		setError("");

		const res = await safeFetch(
			`/auth/updatebasics`,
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
			setError(actionMessage(res, "Could not update your account"));
			shakeElement(form);
			return;
		}
		toast.success("Account has been updated");
		startLeaving(() => router.push(`/auth/profile`));
	};

	return (
		<form onSubmit={upgradeBasics} onReset={() => setError("")}>
			<label htmlFor="username" className="form-label">
				Username
			</label>
			<input
				id="username"
				name="username"
				defaultValue={auth?.data?.username}
				type="text"
				className="form-control mb-3"
				required
				placeholder="john.doe"
			/>
			<label htmlFor="email" className="form-label">
				Primary&nbsp;Email&nbsp;(to&nbsp;manage&nbsp;your&nbsp;emails&nbsp;go&nbsp;to&nbsp;the&nbsp;security&nbsp;page)
			</label>
			<input
				id="email"
				name="email"
				defaultValue={auth?.data?.email}
				type="email"
				className="form-control mb-3"
				disabled
				placeholder="john.doe@demo.com"
			/>
			<label htmlFor="workstatus" className="form-label">
				Work&nbsp;Status
			</label>
			<select
				id="workstatus"
				name="workstatus"
				defaultValue={auth?.data?.workstatus}
				className="form-select mb-3"
			>
				<option value="nini">Nini</option>
				<option value="student">Student</option>
				<option value="unemployed">Unemployed</option>
				<option value="employed">Employed</option>
			</select>
			<label htmlFor="website" className="form-label">
				Website
			</label>
			<input
				id="website"
				name="website"
				defaultValue={auth?.data?.website}
				type="text"
				className="form-control mb-3"
				placeholder="https://demo.com"
			/>
			<h6 className="display-6 text-center text-decoration-underline">
				Socials
			</h6>
			<div className="row">
				<div className="col">
					<label htmlFor="facebook" className="form-label">
						Facebook
					</label>
					<input
						id="facebook"
						name="facebook"
						defaultValue={auth?.data?.social?.facebook}
						type="text"
						className="form-control mb-3"
						placeholder="https://facebook.com"
					/>
				</div>
				<div className="col">
					<label htmlFor="twitter" className="form-label">
						Twitter
					</label>
					<input
						id="twitter"
						name="twitter"
						defaultValue={auth?.data?.social?.twitter}
						type="text"
						className="form-control mb-3"
						placeholder="https://x.com/john.doe"
					/>
				</div>
				<div className="col">
					<label htmlFor="youtube" className="form-label">
						YouTube
					</label>
					<input
						id="youtube"
						name="youtube"
						defaultValue={auth?.data?.social?.youtube}
						type="text"
						className="form-control mb-3"
						placeholder="https://youtube.com/channel/john.doe"
					/>
				</div>
			</div>
			<div className="row">
				<div className="col">
					<label htmlFor="instagram" className="form-label">
						Instagram
					</label>
					<input
						id="instagram"
						name="instagram"
						defaultValue={auth?.data?.social?.instagram}
						type="text"
						className="form-control mb-3"
						placeholder="https://instagram.com/john.doe"
					/>
				</div>
				<div className="col">
					<label htmlFor="linkedIn" className="form-label">
						LinkedIn
					</label>
					<input
						id="linkedIn"
						name="linkedIn"
						defaultValue={auth?.data?.social?.linkedIn}
						type="text"
						className="form-control mb-3"
						placeholder="https://www.linkedin.com/in/john-doe-12345678a/"
					/>
				</div>
			</div>
			<div className="row">
				<div className="col">
					<label htmlFor="steamId" className="form-label">
						Steam Id
					</label>
					<input
						id="steamId"
						name="steamId"
						defaultValue={auth?.data?.social?.steamId}
						type="text"
						className="form-control mb-3"
						placeholder="https://www.steam.com"
					/>
				</div>
				<div className="col">
					<label htmlFor="xboxId" className="form-label">
						Xbox Id
					</label>
					<input
						id="xboxId"
						name="xboxId"
						defaultValue={auth?.data?.social?.xboxId}
						type="text"
						className="form-control mb-3"
						placeholder="https://account.xbox.com/en-us/Profile?csrf=ID"
					/>
				</div>
				<div className="col-lg-12">
					<label htmlFor="indeed" className="form-label">
						Indeed Resume Link
					</label>
					<input
						id="indeed"
						name="indeed"
						defaultValue={auth?.data?.social?.indeed}
						type="text"
						className="form-control mb-3"
						placeholder="https://profile.indeed.com/p/USERNAME-RESUMEID"
					/>
				</div>
			</div>
			{error && (
				<div className="alert alert-danger py-2 px-3 mb-3 small" role="alert">
					{error}
				</div>
			)}
			<FormButtons pending={isSubmitting || isLeaving} />
		</form>
	);
};

export default UpdateBasicsForm;
