import { Button } from "@ui/components/actions/Button";
import { useState } from "react";
import { comparison } from "./diagnostics/comparison";
import type { Report } from "./diagnostics/reports";
import styles from "./Popup.module.css";

function Comparison({ rows }: { rows: ReturnType<typeof comparison> }) {
	return (
		<table>
			<thead>
				<tr>
					<th>項目</th>
					<th>ページ</th>
					<th>Extbox</th>
				</tr>
			</thead>
			<tbody>
				{rows.map(([label, page, extbox]) => (
					<tr key={label}>
						<th scope="row">{label}</th>
						<td>{page}</td>
						<td>{extbox}</td>
					</tr>
				))}
			</tbody>
		</table>
	);
}

export function Diagnostics({ report }: { report: Report }) {
	const [status, setStatus] = useState("");
	const entries = report.fields;
	const rows = comparison(report.comparison);

	async function copy() {
		const lines = rows.length
			? [["項目", "ページ", "Extbox"], ...rows, ...entries]
			: entries;
		const text = lines.map((line) => line.join("　")).join("\n");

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
			{rows.length > 0 && <Comparison rows={rows} />}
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
