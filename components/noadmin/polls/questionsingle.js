"use client";
import Link from "next/link";
import DropdownButton from "react-bootstrap/DropdownButton";
import DeleteModal from "@/components/global/deletemodal";
import ScheduleModal from "@/components/global/schedulemodal";

const Single = ({
	object = {},
	handleDraft = () => {},
	handlePublish = () => {},
	handleTrash = () => {},
	handleSchedule = () => {},
	handleDelete = () => {},
	objects = [],
	setObjects = () => {},
	setTotalResults = () => {},
}) => {
	return (
		<li className="list-group-item">
			<div className="float-start">
				<Link
					href={{
						pathname: `/noadmin/polls/question/${object?._id}/update`,
						query: {},
					}}
					className="me-1"
				>
					{object?.title}
				</Link>
			</div>
			<div className="float-end">
				<div className="blog-item__panel">
					<div className="blog-actions-ellipsis-menu">
						<span className="ellipsis-menu">
							<DropdownButton title="Options" variant="secondary">
								<Link
									href={{
										pathname: `#!`,
										query: {
											isAdmin: true,
										},
									}}
									className="dropdown-item btn btn-link"
								>
									View&nbsp;It
								</Link>
								<button
									className="dropdown-item btn btn-sm"
									onClick={() => handleDraft(object._id)}
								>
									Draft&nbsp;It
								</button>
								<button
									className="dropdown-item btn btn-sm"
									onClick={() => handlePublish(object._id)}
								>
									Publish&nbsp;It
								</button>
								<button
									className="dropdown-item btn btn-sm"
									onClick={() => handleTrash(object._id)}
								>
									Trash&nbsp;It
								</button>
								<ScheduleModal
									object={object}
									as="button"
									size="sm"
									classStr="dropdown-item"
									action={(item, body) => handleSchedule(object._id, body)}
								/>
								<hr />
								<Link
									href={{
										pathname: `/noadmin/comment/create`,
										query: {
											resourceId: object._id,
											onModel: `Question`,
										},
									}}
									className="dropdown-item btn btn-link"
								>
									Add&nbsp;Comment
								</Link>
								<Link
									href={{
										pathname: `/noadmin/reports/create`,
										query: {
											resourceId: object._id,
											onModel: `Question`,
										},
									}}
									className="dropdown-item btn btn-link"
								>
									Add&nbsp;Report
								</Link>
								<hr />
								<DeleteModal
									id={object._id}
									sId={null}
									location=""
									as="button"
									size="sm"
									classStr={`dropdown-item`}
									action={handleDelete}
									allowForce={false}
									action2={() => {}}
									objects={objects}
									setObjects={setObjects}
									setTotalResults={setTotalResults}
									displayText={true}
								/>
							</DropdownButton>
						</span>
					</div>
				</div>
			</div>
		</li>
	);
};

export default Single;
