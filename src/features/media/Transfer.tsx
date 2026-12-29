import { Button } from "@ui/components/actions/Button";
import { useEffect, useState } from "react";
import styles from "./Manager.module.css";
import { save } from "./output/save";
import type { Variant } from "./stream/playlist";

const mib = 1048576;

function transfer() {
	return { controller: new AbortController(), paused: false, stopping: false };
}

function Controls({
	job,
	size,
	isLive,
}: {
	isLive: boolean;
	job: ReturnType<typeof transfer>;
	size: number;
}) {
	const [paused, setPaused] = useState(false);
	const [stopping, setStopping] = useState(false);

	function pause() {
		job.paused = !paused;
		setPaused(!paused);
	}

	function finish() {
		job.stopping = true;
		job.paused = false;
		setStopping(true);
	}

	return (
		<>
			<strong>{(size / mib).toFixed(1)} MiB</strong>
			<div className={styles.actions}>
				<Button disabled={stopping} onClick={pause}>
					{paused ? "再開" : "一時停止"}
				</Button>
				{isLive && (
					<Button disabled={stopping} onClick={finish}>
						{stopping ? "終了中…" : "録画を終了"}
					</Button>
				)}
				<Button onClick={() => job.controller.abort()}>キャンセル</Button>
			</div>
		</>
	);
}

export function Transfer({
	filename,
	url,
	variant,
	onSaving,
}: {
	url: string;
	filename: string;
	variant: Variant;
	onSaving: (isActive: boolean) => void;
}) {
	const [job, setJob] = useState<ReturnType<typeof transfer>>();
	const [message, setMessage] = useState("");
	const [isLive, setLive] = useState(false);
	const [size, setSize] = useState(0);

	useEffect(
		() => () => {
			job?.controller.abort();
		},
		[job],
	);

	async function start() {
		const current = transfer();
		const { controller } = current;
		const abort = () => controller.abort();
		setLive(false);
		setSize(0);
		setMessage("");
		setJob(current);
		onSaving(true);
		window.addEventListener("pagehide", abort);

		try {
			await save(
				{
					url,
					files: variant.files,
					signal: controller.signal,
					stopping: () => current.stopping,
					live: () => setLive(true),
				},
				{
					filename,
					controller,
					paused: () => current.paused,
					progress: setSize,
				},
			);
			setMessage("保存しました");
		} catch {
			setMessage(
				"保存を中止しました。配信形式やアクセス権限を確認してください。",
			);
		} finally {
			window.removeEventListener("pagehide", abort);
			setJob(undefined);
			onSaving(false);
		}
	}

	return (
		<>
			{job ? (
				<Controls job={job} size={size} isLive={isLive} />
			) : (
				<Button onClick={() => void start()}>MP4で保存</Button>
			)}
			<p role="status">{message}</p>
		</>
	);
}
