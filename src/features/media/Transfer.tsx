import { Button } from "@ui/components/actions/Button";
import { SelectInput } from "@ui/components/forms/SelectInput";
import { useEffect, useState } from "react";
import { Diagnostics } from "./Diagnostics";
import styles from "./Popup.module.css";
import { saveAccess } from "./transfer/access";
import type { Action, Progress } from "./transfer/job";

const mib = 1048576;

function CapturePermission() {
	const [needed, setNeeded] = useState(false);
	const [granted, setGranted] = useState(false);

	useEffect(() => {
		void browser.permissions
			.contains(saveAccess)
			.then((allowed) => setNeeded(!allowed));
	}, []);

	async function grant() {
		const allowed = await browser.permissions
			.request(saveAccess)
			.catch(() => false);
		setGranted(allowed);
	}

	if (granted) {
		return <p role="status">ページを再読み込みして再生してください</p>;
	}

	return (
		needed && (
			<Button onClick={() => void grant()}>配信リストの再利用を許可</Button>
		)
	);
}

export function Transfer({
	progress,
	send,
}: {
	progress: Progress;
	send: (action: Action) => void;
}) {
	const [selected, setSelected] = useState(0);
	const [message, setMessage] = useState("");
	const {
		phase,
		file: { name: filename, choices },
		output: { size, isLive },
	} = progress;
	const running = ["saving", "paused", "finishing"].includes(phase);

	async function start() {
		const granted = await browser.permissions
			.request(saveAccess)
			.catch(() => browser.permissions.contains(saveAccess));

		if (granted) {
			send(selected);
		} else {
			setMessage("保存の権限を許可してください");
		}
	}

	return (
		<section className={styles.transfer}>
			<strong>{filename}</strong>
			{phase === "loading" && <p>音声を確認中…</p>}
			{phase === "ready" && choices.length > 1 && (
				<SelectInput
					aria-label="音声"
					value={selected}
					onChange={(event) => setSelected(Number(event.currentTarget.value))}
				>
					{choices.map((choice, index) => (
						<option key={choice} value={index}>
							{choice}
						</option>
					))}
				</SelectInput>
			)}
			{phase === "failed" && <p role="alert">{progress.failure?.message}</p>}
			{progress.failure?.report?.comparison && <CapturePermission />}
			{progress.failure?.report && (
				<Diagnostics report={progress.failure.report} />
			)}
			{phase === "ready" && message && <p role="alert">{message}</p>}
			{running && (
				<p>{size ? `${(size / mib).toFixed(1)} MiB` : "配信データを取得中…"}</p>
			)}
			<div className={styles.actions}>
				{phase === "ready" && (
					<Button onClick={() => void start()}>保存</Button>
				)}
				{phase === "paused" && (
					<Button onClick={() => send("resume")}>再開</Button>
				)}
				{phase === "saving" && (
					<Button onClick={() => send("pause")}>一時停止</Button>
				)}
				{running && isLive && phase !== "finishing" && (
					<Button onClick={() => send("finish")}>録画を終了</Button>
				)}
				{running ? (
					<Button onClick={() => send("cancel")}>キャンセル</Button>
				) : (
					<Button onClick={() => send("close")}>閉じる</Button>
				)}
			</div>
		</section>
	);
}
