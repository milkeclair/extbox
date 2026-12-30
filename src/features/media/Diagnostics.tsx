import { Button } from "@ui/components/actions/Button";
import { useState } from "react";
import type { Report } from "./diagnostics/reports";
import styles from "./Popup.module.css";

export function Diagnostics({ report }: { report: Report }) {
	const [status, setStatus] = useState("");
	const entries = report.fields;

	async function copy() {
		const text = entries
			.map(([label, value]) => `${label}　${value}`)
			.join("\n");

		try {
			await navigator.clipboard.writeText(text);
			setStatus("コピーしました");
		} catch {
			setStatus("コピーできませんでした");
		}
	}

	return (
		<details className={styles.diagnostics}>
			<summary>通信の詳細</summary>
			<dl>
				<div>
					<dt>接続先</dt>
					<dd>{report.origin}</dd>
				</div>
				{entries.map(([label, value]) => (
					<div key={label}>
						<dt>{label}</dt>
						<dd>{value}</dd>
					</div>
				))}
			</dl>
			<Button onClick={() => void copy()}>接続先を除いてコピー</Button>
			{status && <p role="status">{status}</p>}
		</details>
	);
}
