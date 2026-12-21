import { BoardSkeleton } from "@/components/backlog/skeletons";

const Loading = () => {
	return (
		<>
			<header
				className="bg-secondary border-bottom py-5 mb-4"
				aria-hidden="true"
			>
				<div className="container">
					<div className="row my-5">
						<div className="col-lg-12 text-center placeholder-glow">
							<span className="placeholder col-5" style={{ height: "3rem" }} />
						</div>
					</div>
				</div>
			</header>
			<section className="py-5">
				<div className="container-fluid px-3 px-lg-4">
					<div
						className="card rounded-0 mb-1 placeholder-glow"
						aria-hidden="true"
					>
						<div className="card-body">
							<span className="placeholder col-12" />
							<span className="placeholder col-10" />
							<span className="placeholder col-6" />
						</div>
					</div>
					<div className="card rounded-0">
						<BoardSkeleton />
					</div>
				</div>
			</section>
		</>
	);
};

export default Loading;
