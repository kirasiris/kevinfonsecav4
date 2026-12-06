"use client";
import { useRef, useState, useTransition } from "react";
import { toast } from "react-toastify";
import { useRouter } from "next/navigation";
import {
	isFailure,
	safeFetch,
	idOf,
	toMention,
} from "@/helpers/filemanagerhelpers";
import MyTextArea from "@/components/global/myfinaltextarea";
import AdminSidebar from "@/components/noadmin/myfinaladminsidebar";
import FormButtons from "@/components/global/formbuttons";
import { useIsMounted } from "@/components/global/filemanagerui";
import {
	actionMessage,
	shakeElement,
} from "@/components/global/actionfeedback";

const UpdateProductForm = ({ object = {}, token = "", auth = {} }) => {
	const router = useRouter();

	const [showCategories, setShowCategories] = useState(object?.data?.category);

	const isMountedRef = useIsMounted();
	const submittingRef = useRef(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLeaving, startLeaving] = useTransition();
	const [error, setError] = useState("");

	const savedFiles = Array.isArray(object?.data?.files?.extras)
		? object?.data?.files.extras
		: [];

	const rawSubCategories = object?.data?.sub_category;
	const defaultSubCategories = Array.isArray(rawSubCategories)
		? rawSubCategories
		: rawSubCategories
			? [rawSubCategories]
			: [];

	const upgradeProduct = async (e) => {
		e.preventDefault();
		if (submittingRef.current) return;
		const form = e.target;
		const formData = new FormData(form);

		const text = formData.get("text") || "";
		const mentions = JSON.parse(formData.get("text_users") || "[]");
		const tags = JSON.parse(formData.get("text_hashtags") || "[]");
		const extras = JSON.parse(formData.get("text_files") || "[]");

		const bodyUnchanged = text === (object?.data?.text || "");

		const status = formData.get("status");
		const scheduledAtLocal = formData.get("scheduledAt");

		const rawFormData = {
			title: formData.get("title"),
			text: formData.get("text"),
			mentions:
				bodyUnchanged && !mentions.length
					? (object?.data?.mentions || []).map(toMention)
					: mentions,
			tags: bodyUnchanged && !tags.length ? object?.data?.tags || [] : tags,
			price: formData.get("price"),
			isFree: formData.get("isFree"),
			active: formData.get("active"),
			statement_descriptor: formData.get("statement_descriptor"),
			comparePrice: formData.get("comparePrice"),
			sku: formData.get("sku"),
			barcode: formData.get("barcode"),
			category: formData.get("category"),
			sub_category: formData.getAll("sub_category"),
			brand: formData.get("brand"),
			model: formData.get("model"),
			files: {
				avatar: formData.get("file") || undefined,
				extras:
					bodyUnchanged && !extras.length
						? savedFiles.map(idOf).filter(Boolean)
						: extras,
			},
			variants: {},
			specifications: {},
			features: formData.get("features"),
			stockQuantity: formData.get("stockQuantity"),
			lowStockThreshold: formData.get("lowStockThreshold"),
			trackInventory: formData.get("trackInventory"),
			inStock: formData.get("inStock"),
			status: status,
			scheduledAt:
				status === "scheduled" && scheduledAtLocal
					? new Date(scheduledAtLocal).toISOString()
					: null,
			featured: formData.get("featured"),
			package_dimensions: {
				weight: formData.get("weight"),
				length: formData.get("length"),
				width: formData.get("width"),
				height: formData.get("height"),
			},
			shippable: formData.get("shippable"),
			shippingClass: formData.get("shippingClass"),
			commented: formData.get("commented"),
		};

		submittingRef.current = true;
		setIsSubmitting(true);
		setError("");

		const res = await safeFetch(
			`/noadmin/stripe/products/${object?.data?._id}`,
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
			setError(actionMessage(res, "Could not update the product"));
			shakeElement(form);
			return;
		}
		toast.success("Product updated");
		startLeaving(() => router.push(`/nfabusiness/products`));
	};

	const resetProduct = () => {
		setError("");
		setShowCategories(object?.data?.category);
	};

	return (
		<form
			key={object?.data?._id}
			className="row"
			onSubmit={upgradeProduct}
			onReset={resetProduct}
		>
			<div className="col">
				<label htmlFor="title" className="form-label">
					Title
				</label>
				<input
					id="title"
					name="title"
					defaultValue={object?.data?.title}
					type="text"
					className="form-control mb-3"
					required
					placeholder="M4A1"
				/>
				<label htmlFor="text" className="form-label">
					Text
				</label>
				<MyTextArea
					auth={auth}
					token={token}
					id="text"
					name="text"
					defaultValue={object?.data?.text}
					defaultFiles={savedFiles}
					onModel="Product"
					advancedTextEditor={true}
					customPlaceholder="No description"
					charactersLimit={99999}
					isRequired={true}
				/>
				<div className="row">
					<div className="col">
						<label htmlFor="price" className="form-label">
							Price
						</label>
						<input
							id="price"
							name="price"
							defaultValue={object?.data?.price.inHumanFormat}
							type="text"
							className="form-control mb-3"
							required
							placeholder=""
						/>
					</div>
					<div className="col">
						<label htmlFor="comparePrice" className="form-label">
							Compare Price
						</label>
						<input
							id="comparePrice"
							name="comparePrice"
							defaultValue={object?.data?.comparePrice.inHumanFormat}
							type="text"
							className="form-control"
							placeholder=""
						/>

						<p className="text-small mb-3">
							Should always be bigger than price to apply discount
						</p>
					</div>
				</div>
				<div className="row">
					<div className="col">
						<label htmlFor="isFree" className="form-label">
							Is it free?
						</label>
						<select
							id="isFree"
							name="isFree"
							defaultValue={object?.data?.isFree.toString()}
							className="form-select mb-3"
						>
							<option value={true}>Yes</option>
							<option value={false}>No</option>
						</select>
						<p className="text-small mb-3">
							If free, price will be set to zero
						</p>
					</div>
					<div className="col">
						<label htmlFor="active" className="form-label">
							Activate
						</label>
						<select
							id="active"
							name="active"
							defaultValue={object?.data?.active.toString()}
							className="form-select mb-3"
						>
							<option value={true}>Yes</option>
							<option value={false}>No</option>
						</select>
					</div>
					<div className="col">
						<label htmlFor="statement_descriptor" className="form-label">
							Statement Descriptor (22 characters. max)
						</label>
						<input
							id="statement_descriptor"
							name="statement_descriptor"
							defaultValue={object?.data?.statement_descriptor}
							type="text"
							className="form-control mb-3"
							placeholder="This is what will appear in the user's bank statement account"
						/>
					</div>
				</div>
				<div className="row">
					<div className="col">
						<label htmlFor="sku" className="form-label">
							SKU
						</label>
						<input
							id="sku"
							name="sku"
							defaultValue={object?.data?.sku}
							type="text"
							className="form-control mb-3"
							required
							placeholder=""
						/>
					</div>
					<div className="col">
						<label htmlFor="barcode" className="form-label">
							Bar Code
						</label>
						<input
							id="barcode"
							name="barcode"
							defaultValue={object?.data?.barcode}
							type="text"
							className="form-control mb-3"
							required
							placeholder=""
						/>
					</div>
				</div>
				<div className="row">
					<div className="col">
						<label htmlFor="category" className="form-label">
							Category
						</label>
						<select
							id="category"
							name="category"
							defaultValue={object?.data?.category}
							className="form-select mb-3"
							onChange={(e) => setShowCategories(e.target.value)}
							required
						>
							<option value="all">Choose an option</option>
							<option value="accessories">Accessories</option>
							<option value="clothing">Clothing</option>
						</select>
					</div>
					{showCategories === "accessories" && (
						<div className="col">
							<label htmlFor="sub_category" className="form-label">
								Sub categories for accessories
							</label>
							<select
								id="sub_category"
								name="sub_category"
								defaultValue={defaultSubCategories}
								className="form-select mb-3"
								multiple
							>
								<option value="all">All</option>
								<option value="magazines">Magazines</option>
								<option value="buttstocks">Butt Stocks</option>
								<option value="grips">Grips</option>
								<option value="handguards">Handguards</option>
								<option value="slings">Slings</option>
								<option value="optics">Optics</option>
								<option value="mounts">Mounts</option>
								<option value="tools">Tools</option>
							</select>
						</div>
					)}
					{showCategories === "clothing" && (
						<div className="col">
							<label htmlFor="sub_category" className="form-label">
								Sub categories for clothing
							</label>
							<select
								id="sub_category"
								name="sub_category"
								defaultValue={defaultSubCategories}
								className="form-select mb-3"
								multiple
							>
								<option value="all">All</option>
								<option value="male">Male</option>
								<option value="female">Female</option>
								<option value="unisex">Unisex</option>
								<option value="shirts">Shirts</option>
								<option value="shorts">Shorts</option>
								<option value="pants">Pants</option>
								<option value="footwear">Footwear</option>
								<option value="outerwear">Outerwear</option>
							</select>
						</div>
					)}
				</div>
				<div className="row">
					<div className="col">
						<label htmlFor="brand" className="form-label">
							Brand / Manufacturer
						</label>
						<input
							id="brand"
							name="brand"
							defaultValue={object?.data?.brand}
							type="text"
							className="form-control mb-3"
							placeholder="Ruger"
						/>
					</div>
					<div className="col">
						<label htmlFor="model" className="form-label">
							Model
						</label>
						<input
							id="model"
							name="model"
							defaultValue={object?.data?.model}
							type="text"
							className="form-control mb-3"
							placeholder="AR15"
						/>
					</div>
				</div>
				{/* Files */}
				{/* Variants */}
				{/* Specifications */}
				<div className="row">
					<div className="col">
						<label htmlFor="features" className="form-label">
							Features
						</label>
						<input
							id="features"
							name="features"
							defaultValue={object?.data?.features}
							type="text"
							className="form-control mb-3"
							placeholder="COL123456"
						/>
					</div>
					<div className="col">
						<label htmlFor="stockQuantity" className="form-label">
							Stock Quantity
						</label>
						<input
							id="stockQuantity"
							name="stockQuantity"
							defaultValue={object?.data?.stockQuantity}
							type="text"
							className="form-control mb-3"
							placeholder=""
						/>
					</div>
					<div className="col">
						<label htmlFor="lowStockThreshold" className="form-label">
							Low Stock Threshold
						</label>
						<input
							id="lowStockThreshold"
							name="lowStockThreshold"
							defaultValue={object?.data?.lowStockThreshold}
							min="5"
							type="text"
							className="form-control mb-3"
							placeholder=""
						/>
					</div>
				</div>
				<div className="row">
					<div className="col">
						<label htmlFor="trackInventory" className="form-label">
							Track Inventory
						</label>
						<select
							id="trackInventory"
							name="trackInventory"
							defaultValue={object?.data?.trackInventory.toString()}
							className="form-select mb-3"
						>
							<option value={true}>Yes</option>
							<option value={false}>No</option>
						</select>
					</div>
					<div className="col">
						<label htmlFor="inStock" className="form-label">
							In Stock
						</label>
						<select
							id="inStock"
							name="inStock"
							defaultValue={object?.data?.inStock.toString()}
							className="form-select mb-3"
						>
							<option value={true}>Yes</option>
							<option value={false}>No</option>
						</select>
					</div>
				</div>
				<div className="row">
					<div className="col">
						<label htmlFor="weight" className="form-label">
							Weight
						</label>
						<input
							id="weight"
							name="weight"
							defaultValue={object?.data?.package_dimensions?.weight}
							type="text"
							className="form-control mb-3"
							placeholder=""
						/>
					</div>
					<div className="col">
						<label htmlFor="length" className="form-label">
							Length
						</label>
						<input
							id="length"
							name="length"
							defaultValue={object?.data?.package_dimensions?.length}
							type="text"
							className="form-control mb-3"
							placeholder=""
						/>
					</div>
					<div className="col">
						<label htmlFor="width" className="form-label">
							Width
						</label>
						<input
							id="width"
							name="width"
							defaultValue={object?.data?.package_dimensions?.width}
							type="text"
							className="form-control mb-3"
							placeholder=""
						/>
					</div>
					<div className="col">
						<label htmlFor="height" className="form-label">
							Height
						</label>
						<input
							id="height"
							name="height"
							defaultValue={object?.data?.package_dimensions?.height}
							type="text"
							className="form-control mb-3"
							placeholder=""
						/>
					</div>
				</div>
				<div className="row">
					<div className="col">
						<label htmlFor="shippable" className="form-label">
							Shippable
						</label>
						<select
							id="shippable"
							name="shippable"
							defaultValue={object?.data?.shippable.toString()}
							className="form-select mb-3"
						>
							<option value={true}>Yes</option>
							<option value={false}>No</option>
						</select>
					</div>
					<div className="col">
						<label htmlFor="shippingClass" className="form-label">
							Shipping Class
						</label>
						<select
							id="shippingClass"
							name="shippingClass"
							defaultValue={object?.data?.shippingClass}
							className="form-select mb-3"
							required
						>
							<option value={`standard`}>Standard</option>
							<option value={`oversized`}>Oversized</option>
							<option value={`hazmat`}>Hazmat</option>
							<option value={`restricted`}>Restricted</option>
						</select>
					</div>
				</div>
			</div>
			<div className="col-lg-3">
				<AdminSidebar
					displayCategoryField={false}
					displayAvatar={true}
					avatar={object?.data?.files}
					avatarFormat={object?.data?.files?.avatar?.format_type}
					status={object?.data?.status}
					scheduledAt={object?.data?.scheduledAt}
					fullWidth={false}
					password=""
					featured={object?.data?.featured.toString()}
					commented={object?.data?.commented.toString()}
					embedding={false}
					category={undefined}
					categories={[]}
					multiple_categories={false}
				/>
				<br />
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

export default UpdateProductForm;
