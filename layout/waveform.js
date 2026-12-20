"use client";
import { useEffect, useRef, useState } from "react";
import WaveSurfer from "wavesurfer.js";
import { FaPlayCircle, FaPauseCircle, FaStop } from "react-icons/fa";
import { GoMute, GoUnmute } from "react-icons/go";

/*
 *
 * https://andreidobrinski.com/blog/implementing-an-audio-waveform-with-react-hooks-and-wavesurferjs/
 *
 */
const formatTime = (seconds) => {
	const minutes = Math.floor(seconds / 60);
	const secondsRemainder = Math.round(seconds) % 60;
	const paddedSeconds = `0${secondsRemainder}`.slice(-2);
	return `${minutes}:${paddedSeconds}`;
};

const Waveform = ({ src = "", styleGiven = {} }) => {
	const [isPlaying, setIsPlaying] = useState(false);
	const [isMute, setIsMute] = useState(false);

	// Refs instead of `#waveform-${id}` lookups: a feed renders many players and
	// they all used the default id, so every one drew into the first container.
	const containerRef = useRef(null);
	const timeRef = useRef(null);
	const durationRef = useRef(null);
	const hoverRef = useRef(null);
	const wavesurferRef = useRef(null);

	useEffect(() => {
		const container = containerRef.current;
		if (!container || !src) return;

		const wavesurfer = WaveSurfer.create({
			container,
			waveColor: "#333",
			progressColor: "#f50",
			cursorColor: "#f50",
			barWidth: 3,
			barHeight: 1,
			barRadius: 0,
			barGap: null,
			height: 100,
		});
		wavesurferRef.current = wavesurfer;

		// destroy() aborts a pending load; that rejection is expected.
		wavesurfer.load(src).catch((err) => {
			if (err?.name !== "AbortError") console.error(err);
		});

		wavesurfer.on("timeupdate", (currentTime) => {
			if (timeRef.current)
				timeRef.current.textContent = formatTime(currentTime);
		});
		wavesurfer.on("decode", (finalDuration) => {
			if (durationRef.current)
				durationRef.current.textContent = formatTime(finalDuration);
		});
		wavesurfer.on("interaction", () => wavesurfer.playPause());
		wavesurfer.on("play", () => setIsPlaying(true));
		wavesurfer.on("pause", () => setIsPlaying(false));
		wavesurfer.on("finish", () => setIsPlaying(false));

		const onPointerMove = (e) => {
			if (hoverRef.current) hoverRef.current.style.width = `${e.offsetX}px`;
		};
		container.addEventListener("pointermove", onPointerMove);

		return () => {
			container.removeEventListener("pointermove", onPointerMove);
			wavesurfer.destroy();
			wavesurferRef.current = null;
			setIsPlaying(false);
		};
	}, [src]);

	const handlePlayPause = () => {
		wavesurferRef.current?.playPause();
	};

	const handleStop = () => {
		wavesurferRef.current?.stop();
	};

	const toggleMute = () => {
		const wavesurfer = wavesurferRef.current;
		if (!wavesurfer) return;
		wavesurfer.setMuted(!isMute);
		setIsMute(!isMute);
	};

	return (
		<div className="row">
			<div className="col-lg-12">
				<div className="waveform" ref={containerRef} style={styleGiven}>
					<div className="waveform-time" ref={timeRef} />
					<div className="waveform-duration" ref={durationRef} />
					<div className="waveform-hover" ref={hoverRef} />
				</div>
			</div>
			<div className="btn-group">
				<button
					type="button"
					className="btn btn-secondary btn-sm rounded-0"
					onClick={handlePlayPause}
					aria-label={isPlaying ? "Pause" : "Play"}
				>
					{isPlaying ? (
						<FaPauseCircle style={{ fontSize: "25px" }} />
					) : (
						<FaPlayCircle style={{ fontSize: "25px" }} />
					)}
				</button>
				<button
					type="button"
					className="btn btn-secondary btn-sm rounded-0"
					onClick={handleStop}
					aria-label="Stop"
				>
					<FaStop />
				</button>
				<button
					type="button"
					className="btn btn-secondary btn-sm rounded-0"
					onClick={toggleMute}
					aria-label={isMute ? "Unmute" : "Mute"}
					aria-pressed={isMute}
				>
					{isMute ? (
						<GoMute style={{ fontSize: "25px" }} />
					) : (
						<GoUnmute style={{ fontSize: "25px" }} />
					)}
				</button>
			</div>
		</div>
	);
};

export default Waveform;
