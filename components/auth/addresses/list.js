"use client";
import { useState } from "react";
import ErrorPage from "@/layout/errorpage";
import DeleteModal from "@/components/global/deletemodal";

const List = ({
	objects = [],
	handleIsPrimary = () => {},
	handleRemoveAddress = () => {},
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
		typeof handleRemoveAddress !== "function" &&
		handleRemoveAddress !== "" &&
		handleRemoveAddress !== undefined &&
		handleRemoveAddress !== null
	) {
		return (
			<ErrorPage
				statusCodeMessage={
					"The handleRemoveAddress parameter is not a function!. Please try again"
				}
			/>
		);
	}

	const primaryId =
		objects.find((object) => object?.isPrimary === true)?._id || null;

	return (
		objects.length > 0 && (
			<>
				<hr />
				{objects.map((object) => {
					const isPrimary = object?._id === primaryId;
					const stateId = `text-${object._id}-state`;

					return (
						<div key={object._id} className="d-flex mb-3">
							<input
								id={`text-${object._id}`}
								name="address"
								value={object?.address}
								type="text"
								className={`form-control me-2${isPrimary ? " is-valid" : ""}`}
								disabled
								placeholder={object?.address}
								aria-describedby={stateId}
							/>
							<span id={stateId} className="visually-hidden">
								{isPrimary ? "Primary address" : "Secondary address"}
							</span>
							<button
								className="btn btn-success btn-sm me-2"
								onClick={() => handleIsPrimary(object?._id)}
								disabled={isPrimary}
								title={
									isPrimary
										? "This is already your primary address"
										: "Make this your primary address"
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
								action={handleRemoveAddress}
								allowForce={true}
								action2={() => {}}
								objects={newobjects}
								setObjects={setNewObjects}
								setTotalResults={setTotalResults}
								displayText={false}
								itemTitle={object?.address}
							/>
						</div>
					);
				})}
			</>
		)
	);
};

export default List;
