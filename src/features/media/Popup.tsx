import type { PanelProps } from "@extension/feature/panel";
import { Button } from "@ui/components/actions/Button";
import { useState } from "react";
import { page } from "./detect/page";
import { List } from "./List";
import styles from "./Popup.module.css";
import { openStream } from "./save/open";

export default function Popup({ run }: Pick<PanelProps, "run">) {
	const [result, setResult] = useState<Awaited<ReturnType<typeof page>>>();
	const [busy, setBusy] = useState(false);
	const title = result ? "再検索" : "メディアを検索";

	async function load() {
		setResult(undefined);
		setBusy(true);

		try {
			setResult(await page());
		} finally {
			setBusy(false);
		}
	}

	return (
		<div className={styles.panel}>
			<Button disabled={busy} onClick={() => run(load())}>
				{busy ? "検索中…" : title}
			</Button>
			{result && (
				<>
					<List {...result} run={run} />
					<Button onClick={() => run(openStream(result.origin, result.tabId))}>
						通信から探す
					</Button>
				</>
			)}
		</div>
	);
}
