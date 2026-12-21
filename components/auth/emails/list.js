"use client";
import { useState } from "react";
import ErrorPage from "@/layout/errorpage";
import DeleteModal from "@/components/global/deletemodal";

const List = ({
	objects = [],
	primaryEmail = "",
	handleIsPrimary = () => {},
	handleRemoveEmail = () => {},
}) => {
	const [newobjects, setNewObjects] = useState(objects);
	const [, setTotalResults] = useState({
		...objects,
		countAll: objects.length,
	});

	if (
		typeof handleIsPrimary !== "function" &&
		handleIsPrimary !== "" &&
		handleIsPrimary !== undefined &&
		handleIsPrimary !== null
	) {
		return (
			<ErrorPage
				statusCodeMessage={
					"The handleIsPrimary parameter is not a function!. Please try again"
				}
			/>
		);
	}

	if (
		typeof handleRemoveEmail !== "function" &&
		handleRemoveEmail !== "" &&
		handleRemoveEmail !== undefined &&
		handleRemoveEmail !== null
	) {
		return (
			<ErrorPage
				statusCodeMessage={
					"The handleRemoveEmail parameter is not a function!. Please try again"
				}
			/>
		);
	}

	const primaryId =
		objects.find(
			(object) => primaryEmail !== "" && object?.address === primaryEmail,
		)?._id ||
		objects.find((object) => object?.isPrimary === true)?._id ||
		null;

	return (
		objects.length > 0 && (
			<>
				<hr />
				{objects.map((object) => {
					const isPrimary = object?._id === primaryId;
					const stateId = `email-${object._id}-state`;

					return (
						<div key={object._id} className="d-flex mb-3">
							<input
								id={`email-${object._id}`}
								name="address"
								value={object?.address}
								type="email"
								className={`form-control me-2${isPrimary ? " is-valid" : object?.isVerified ? "" : " is-invalid"}`}
								disabled
								placeholder={object?.address}
								aria-describedby={stateId}
							/>
							<span id={stateId} className="visually-hidden">
								{isPrimary
									? "Primary email"
									: object?.isVerified
										? "Verified"
										: "Not verified yet"}
							</span>
							<button
								className="btn btn-success btn-sm me-2"
								onClick={() => handleIsPrimary(object?._id)}
								disabled={isPrimary || !object?.isVerified}
								title={
									isPrimary
										? "This is already your primary email"
										: object?.isVerified
											? "Make this your primary email"
											: "Verify this email before making it primary"
								}
							>
								Primary?
							</button>
							<DeleteModal
								id={object?._id}
								sId={null}
								location=""
								as="button"
								size="sm"
								classStr="btn btn-danger btn-sm"
								action={handleRemoveEmail}
								allowForce={false}
								action2={() => {}}
								objects={newobjects}
								setObjects={setNewObjects}
								setTotalResults={setTotalResults}
								displayText={false}
								itemTitle={object?.address}
								disabled={isPrimary}
							/>
						</div>
					);
				})}
			</>
		)
	);
};

export default List;
