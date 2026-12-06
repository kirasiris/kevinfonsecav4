"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import QRC from "@/components/global/qrcode";
import FormButtons from "@/components/global/formbuttons";
import { isFailure, safeFetch } from "@/helpers/filemanagerhelpers";
import { useIsMounted } from "@/components/global/filemanagerui";
import {
	actionMessage,
	shakeElement,
} from "@/components/global/actionfeedback";

const qrCodeFrom = (object) => ({
	url: object?.data?.url || "",
	qrmargin: 5,
	qrcodesize: 300,
	securitylevel: object?.data?.securitylevel || "L",
	imageurl: object?.data?.logo?.url || "",
	imagewidth: 100,
	imageheight: 100,
});

const CreateQrCodeForm = ({ auth = {}, object = {} }) => {
	const router = useRouter();
	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLeaving, startLeaving] = useTransition();
	const [error, setError] = useState("");

	const [qrcodeData, setQrCodeData] = useState(() => qrCodeFrom(object));

	const {
		url,
		qrmargin,
		qrcodesize,
		securitylevel,
		imageurl,
		imagewidth,
		imageheight,
	} = qrcodeData;

	const addQrCode = async (e) => {
		e.preventDefault();
		if (submittingRef.current) {
			return;
		}
		const form = e.currentTarget;
		const formData = new FormData(form);

		const rawFormData = {
			title: formData.get("title") || object?.data?.title,
			url: formData.get("url") || object?.data?.url,
			qrmargin: formData.get("qrmargin") || object?.data?.qrmargin,
			qrcodesize: formData.get("qrcodesize") || object?.data?.qrcodesize,
			securitylevel:
				formData.get("securitylevel") || object?.data?.securitylevel,
			name: formData.get("name"),
			email: formData.get("email"),
			user: auth ? auth?.userId : undefined,
			website: process.env.NEXT_PUBLIC_WEBSITE_NAME,
			logo: {
				url: formData.get("imageurl"),
				width: formData.get("imagewidth"),
				height: formData.get("imageheight"),
			},
			status: "published",
		};

		submittingRef.current = true;
		setIsSubmitting(true);
		setError("");
		const res = await safeFetch(
			`/global/qrcodes`,
			"POST",
			"no-cache",
			rawFormData,
			undefined,
			false,
			false,
		);
		submittingRef.current = false;
		if (!isMountedRef.current) {
			return;
		}
		setIsSubmitting(false);

		if (isFailure(res)) {
			setError(actionMessage(res, "Could not create the QR code"));
			shakeElement(form);
			return;
		}
		toast.success("QR Code created");
		startLeaving(() => router.push(`/qrcode/${res.data._id}`));
	};

	const resetForm = () => {
		setError("");
		setQrCodeData(qrCodeFrom(object));
	};

	return (
		<>
			<div className="align-content-center border border-5 d-flex justify-content-center">
				<QRC
					value={url}
					qrmargin={qrmargin}
					qrcodesize={qrcodesize}
					securitylevel={securitylevel}
					imgsrc={imageurl}
					imgwidth={imagewidth}
					imgheight={imageheight}
					title={url ? `QR code preview for ${url}` : "QR code preview"}
				/>
			</div>
			<form onSubmit={addQrCode} onReset={resetForm}>
				<label htmlFor="title" className="form-label">
					Title
				</label>
				<input
					id="title"
					name="title"
					defaultValue={"" || object?.data?.title}
					type="text"
					className="form-control mb-3"
					placeholder="Demo"
				/>
				<label htmlFor="url" className="form-label">
					URL
				</label>
				<input
					id="url"
					name="url"
					defaultValue={"" || object?.data?.url}
					onChange={(e) => {
						setQrCodeData({
							...qrcodeData,
							url: e.target.value,
						});
					}}
					type="text"
					className="form-control mb-3"
					placeholder="https://demo.com"
				/>
				<label htmlFor="qrmargin" className="form-label">
					QR Margin
				</label>
				<input
					id="qrmargin"
					name="qrmargin"
					defaultValue={"5" || object?.data?.qrmargin}
					onChange={(e) => {
						setQrCodeData({
							...qrcodeData,
							qrmargin: e.target.value,
						});
					}}
					type="number"
					className="form-control mb-3"
					placeholder="5"
				/>
				<label htmlFor="qrcodesize" className="form-label">
					QR Code Size
				</label>
				<input
					id="qrcodesize"
					name="qrcodesize"
					defaultValue={"300" || object?.data?.qrcodesize}
					onChange={(e) => {
						setQrCodeData({
							...qrcodeData,
							qrcodesize: e.target.value,
						});
					}}
					type="number"
					className="form-control mb-3"
					placeholder="300"
				/>
				<label htmlFor="securitylevel" className="form-label">
					Security Level
				</label>
				<select
					id="securitylevel"
					name="securitylevel"
					defaultValue={"" || object?.data?.securitylevel}
					onChange={(e) => {
						setQrCodeData({
							...qrcodeData,
							securitylevel: e.target.value,
						});
					}}
					className="form-select mb-3"
				>
					<option value="L">Low</option>
					<option value="M">Medium</option>
					<option value="Q">Quality</option>
					<option value="H">High</option>
				</select>
				<label htmlFor="imageurl" className="form-label">
					Image Url
				</label>
				<input
					id="imageurl"
					name="imageurl"
					defaultValue={"" || object?.data?.logo?.url}
					onChange={(e) => {
						setQrCodeData({
							...qrcodeData,
							imageurl: e.target.value,
						});
					}}
					type="text"
					className="form-control mb-3"
					placeholder="https://demo.com/src/images/demo.png"
				/>
				<label htmlFor="imagewidth" className="form-label">
					Image Width
				</label>
				<input
					id="imagewidth"
					name="imagewidth"
					defaultValue={"100" || object?.data?.logo?.width}
					onChange={(e) => {
						setQrCodeData({
							...qrcodeData,
							imagewidth: e.target.value,
						});
					}}
					type="number"
					className="form-control mb-3"
					placeholder="100"
				/>
				<label htmlFor="imageheight" className="form-label">
					Image Height
				</label>
				<input
					id="imageheight"
					name="imageheight"
					defaultValue={"100" || object?.data?.logo?.height}
					onChange={(e) => {
						setQrCodeData({
							...qrcodeData,
							imageheight: e.target.value,
						});
					}}
					type="number"
					className="form-control mb-3"
					placeholder="100"
				/>
				<h2>User Information</h2>
				<div className="row g-2">
					<div className="col-md">
						<div className="form-floating">
							<input
								id="name"
								name="name"
								defaultValue=""
								type="text"
								className="form-control mb-3"
								required
								placeholder="John Doe"
							/>
							<label htmlFor="name">Name</label>
						</div>
					</div>
					<div className="col-md">
						<div className="form-floating">
							<input
								id="email"
								name="email"
								defaultValue=""
								type="text"
								className="form-control mb-3"
								required
								placeholder="john.doe@demo.com"
							/>
							<label htmlFor="email">Email</label>
						</div>
					</div>
				</div>
				{error && (
					<div className="alert alert-danger py-2 px-3 mb-3 small" role="alert">
						{error}
					</div>
				)}
				<FormButtons pending={isSubmitting || isLeaving} />
			</form>
		</>
	);
};

export default CreateQrCodeForm;
