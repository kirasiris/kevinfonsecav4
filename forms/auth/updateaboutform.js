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
import MyTextArea from "@/components/global/myfinaltextarea";

const UpdateAboutForm = ({ auth = {}, profiles = [] }) => {
	const router = useRouter();
	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLeaving, startLeaving] = useTransition();
	const [error, setError] = useState("");

	const [showPartner, setShowPartner] = useState(
		auth?.data?.relationshipStatus === "taken",
	);

	const partners = (profiles?.data || []).filter(
		(excludedUser) => excludedUser._id !== auth?.data?._id,
	);

	const upgradeAbout = async (e) => {
		e.preventDefault();
		if (submittingRef.current) return;
		const form = e.target;
		const formData = new FormData(form);

		const rawFormData = {
			name: formData.get("name"),
			sex: formData.get("sex"),
			gender: formData.get("gender"),
			relationshipStatus: formData.get("relationshipStatus"),
			inRelationshipWith: formData.get("inRelationshipWith"),
			company: formData.get("company"),
			phoneNumber: formData.get("phoneNumber"),
			age: formData.get("age"),
			text: formData.get("text"),
			tags: formData.get("tags"),
		};

		submittingRef.current = true;
		setIsSubmitting(true);
		setError("");

		const res = await safeFetch(
			`/auth/updateabout`,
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

	const resetAbout = () => {
		setError("");
		setShowPartner(auth?.data?.relationshipStatus === "taken");
	};

	return (
		<form onSubmit={upgradeAbout} onReset={resetAbout}>
			<label htmlFor="name" className="form-label">
				Name
			</label>
			<input
				id="name"
				name="name"
				defaultValue={auth?.data?.name}
				type="text"
				className="form-control mb-3"
				required
				placeholder="John Doe"
			/>
			<label htmlFor="sex" className="form-label">
				Sex
			</label>
			<input
				id="sex"
				name="sex"
				defaultValue={auth?.data?.sex}
				type="text"
				className="form-control mb-3"
				placeholder="male"
			/>
			<label htmlFor="gender" className="form-label">
				Gender
			</label>
			<select
				id="gender"
				name="gender"
				defaultValue={auth?.data?.gender}
				className="form-select mb-3"
			>
				<option value={`non-binary`}>Non&nbsp;binary</option>
				<option value={`intersex`}>Intersex</option>
				<option value={`gender-variance`}>Gender&nbsp;variance</option>
				<option value={`male`}>Male</option>
				<option value={`butch`}>Butch</option>
				<option value={`transgender`}>Transgender</option>
				<option value={`agender`}>Agender</option>
				<option value={`pangender`}>Pangender</option>
				<option value={`demigender`}>Demigender</option>
				<option value={`female`}>Cis&nbsp;woman</option>
				<option value={`cisgender`}>Cis&nbsp;gender</option>
				<option value={`bigender`}>Bi&nbsp;gender</option>
				<option value={`androgyne`}>Androgyne</option>
				<option value={`trigender`}>Trigender</option>
				<option value={`neutral`}>Neutral</option>
			</select>
			<div className="row">
				<div className="col">
					<label htmlFor="relationshipStatus" className="form-label">
						Relationship&nbsp;Status
					</label>
					<select
						id="relationshipStatus"
						name="relationshipStatus"
						defaultValue={auth?.data?.relationshipStatus}
						className="form-select mb-3"
						onChange={(e) => setShowPartner(e.target.value === "taken")}
					>
						<option value="single">Single</option>
						<option value="taken">Taken</option>
						<option value="complicated">Complicated</option>
						<option value="widowed">Widowed</option>
						<option value="divorced">Divorced</option>
					</select>
				</div>
				{showPartner && partners.length >= 1 && (
					<div className="col">
						<label htmlFor="inRelationshipWith" className="form-label">
							In&nbsp;Relationship&nbsp;With?
						</label>
						<select
							id="inRelationshipWith"
							name="inRelationshipWith"
							defaultValue={auth?.data?.inRelationshipWith?._id}
							className="form-select mb-3"
						>
							{partners.map((user) => (
								<option key={user._id} value={user._id}>
									{user.username}
								</option>
							))}
						</select>
					</div>
				)}
			</div>
			<label htmlFor="company" className="form-label">
				Company
			</label>
			<input
				id="company"
				name="company"
				defaultValue={auth?.data?.company}
				type="text"
				className="form-control mb-3"
				placeholder="John Doe's Business"
			/>
			<label htmlFor="phoneNumber" className="form-label">
				Phone Number
			</label>
			<input
				id="phoneNumber"
				name="phoneNumber"
				defaultValue={auth?.data?.phoneNumber}
				type="text"
				className="form-control mb-3"
				placeholder="012-345-6789"
			/>
			<label htmlFor="age" className="form-label">
				Age
			</label>
			<input
				id="age"
				name="age"
				defaultValue={auth?.data?.age}
				type="number"
				className="form-control mb-3"
				min={18}
				max={99}
				placeholder="18"
			/>
			<label htmlFor="bio" className="form-label">
				Bio
			</label>
			<MyTextArea
				auth={undefined}
				token={undefined}
				id="text"
				name="text"
				defaultValue={auth?.data?.bio}
				onModel="User"
				advancedTextEditor={false}
				customPlaceholder="Lets get to know you!"
				charactersLimit={99999}
				isRequired={false}
			/>
			<label htmlFor="tags" className="form-label">
				Skills
			</label>
			<input
				id="tags"
				name="tags"
				defaultValue={auth?.data?.tags}
				type="text"
				className="form-control mb-3"
				required
				placeholder="html, css, javascript, php, etc"
			/>
			{error && (
				<div className="alert alert-danger py-2 px-3 mb-3 small" role="alert">
					{error}
				</div>
			)}
			<FormButtons pending={isSubmitting || isLeaving} />
		</form>
	);
};

export default UpdateAboutForm;
