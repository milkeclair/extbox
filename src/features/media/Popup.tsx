import type { PanelProps } from "@extension/feature/panel";
import { useEffect, useState } from "react";
import { page } from "./detect/page";
import styles from "./Popup.module.css";
import { Watch } from "./Watch";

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
			<Watch result={result} run={run} />
		</div>
	);
}
