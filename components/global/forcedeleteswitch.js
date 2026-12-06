"use client";
import { useId } from "react";

export const asksForForce = (message) =>
	typeof message === "string" && /force=true/i.test(message);

const ForceDeleteSwitch = ({
	checked = false,
	onChange = () => {},
	disabled = false,
	help = "",
}) => {
	const id = useId();
	const helpId = `${id}-help`;

	return (
		<div className="form-check form-switch mt-3 mb-0">
			<input
				id={id}
				type="checkbox"
				role="switch"
				className="form-check-input"
				checked={checked}
				onChange={(e) => onChange(e.target.checked)}
				disabled={disabled}
				aria-describedby={help ? helpId : undefined}
			/>
			<label htmlFor={id} className="form-check-label">
				Force delete
			</label>
			{help && (
				<div id={helpId} className="form-text mt-0">
					{help}
				</div>
			)}
		</div>
	);
};

export default ForceDeleteSwitch;
