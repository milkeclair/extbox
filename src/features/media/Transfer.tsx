import { Button } from "@ui/components/actions/Button";
import { SelectInput } from "@ui/components/forms/SelectInput";
import { useState } from "react";
import styles from "./Popup.module.css";
import type { Action, Progress } from "./transfer/job";

const mib = 1048576;
const access: browser.permissions.Permissions = {
	permissions: ["webRequestBlocking", "webRequestFilterResponse"],
};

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
		file: { name: filename, choices, shouldUseLogin },
		output: { size, isLive },
	} = progress;
	const running = ["saving", "paused", "finishing"].includes(phase);

	async function start() {
		const granted = await browser.permissions
			.request(access)
			.catch(() => browser.permissions.contains(access));

		if (granted) {
			send(selected);
		} else {
			setMessage("MP4保存の権限を許可してください");
		}
	}

	return (
		<section className={styles.transfer}>
			<strong>{filename}</strong>
			{shouldUseLogin && <p>ログイン状態を使用</p>}
			{phase === "loading" && <p>画質を取得中…</p>}
			{phase === "ready" && choices.length > 1 && (
				<SelectInput
					aria-label="画質"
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
			{phase === "failed" && <p role="alert">{progress.message}</p>}
			{phase === "done" && <p>保存しました</p>}
			{phase === "ready" && message && <p role="alert">{message}</p>}
			{running && (
				<p>{size ? `${(size / mib).toFixed(1)} MiB` : "配信データを取得中…"}</p>
			)}
			<div className={styles.actions}>
				{phase === "ready" && (
					<Button onClick={() => void start()}>MP4で保存</Button>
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
