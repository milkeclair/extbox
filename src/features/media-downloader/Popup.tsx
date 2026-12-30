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
		const port = browser.runtime.connect({ name: portName });
		connection.current = port;
		port.onMessage.addListener((items) => {
			if (Array.isArray(items)) {
				setTasks(items);
			}
		});
		page()
			.then(setResult)
			.catch(() => setMessage("このページではメディアを取得できません"));

		return () => port.disconnect();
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
