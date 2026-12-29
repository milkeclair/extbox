import type { PanelProps } from "@extension/feature/panel";
import { Button } from "@ui/components/actions/Button";
import { useEffect, useState } from "react";
import { page } from "./detect/page";
import { List } from "./List";
import styles from "./Popup.module.css";
import { openStream } from "./save/open";

export default function Popup({ run }: Pick<PanelProps, "run">) {
	const [result, setResult] = useState<Awaited<ReturnType<typeof page>>>();
	const [message, setMessage] = useState("検索中…");

	useEffect(() => {
		page()
			.then(setResult)
			.catch(() => setMessage("このページではメディアを取得できません"));
	}, []);

	if (!result) {
		return <p className={styles.panel}>{message}</p>;
	}

	return (
		<div className={styles.panel}>
			<List {...result} run={run} />
			<Button onClick={() => run(openStream(result.origin, result.tabId))}>
				通信の検出
			</Button>
		</div>
	);
}
