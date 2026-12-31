import { prepareTransfers } from "@adapter/media/prepare";
import type { PanelProps } from "@extension/feature/panel";
import { useEffect, useRef, useState } from "react";
import { page } from "./detect/page";
import styles from "./Popup.module.css";
import { Transfer } from "./Transfer";
import type { Progress } from "./transfer/job";
import type { Command } from "./transfer/listen";
import { portName } from "./transfer/portName";
import { Watch } from "./Watch";

export default function Popup({ run }: Pick<PanelProps, "run">) {
	const [result, setResult] = useState<Awaited<ReturnType<typeof page>>>();
	const [message, setMessage] = useState("検索中…");
	const [tasks, setTasks] = useState<Progress[]>([]);
	const connection = useRef<browser.runtime.Port | null>(null);

	useEffect(() => {
		const controller = new AbortController();
		function update(items: unknown) {
			if (Array.isArray(items)) {
				setTasks(items);
			}
		}

		async function connect() {
			await prepareTransfers();

			if (controller.signal.aborted) {
				return;
			}

			const port = browser.runtime.connect({ name: portName });
			connection.current = port;
			port.onMessage.addListener(update);
			setResult(await page());
		}
		void connect().catch(() =>
			setMessage("このページではメディアを取得できません"),
		);

		return () => {
			controller.abort();
			connection.current?.disconnect();
		};
	}, []);

	function send(command: Command) {
		connection.current?.postMessage(command);
	}

	return (
		<div className={styles.panel}>
			{tasks.map((task) => (
				<Transfer
					key={task.id}
					progress={task}
					send={(action) => send({ id: task.id, action })}
				/>
			))}
			{result ? (
				<Watch result={result} run={run} open={send} />
			) : (
				<p>{message}</p>
			)}
		</div>
	);
}
