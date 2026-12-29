import { Button } from "@ui/components/actions/Button";
import { SelectInput } from "@ui/components/forms/SelectInput";
import { useEffect, useState } from "react";
import styles from "./Manager.module.css";
import { inspect } from "./stream/inspect";
import type { Variant } from "./stream/playlist";
import { sourceUrl } from "./stream/source";
import { Transfer } from "./Transfer";
import { Watch } from "./Watch";

export function Manager() {
	const [source, setSource] = useState<Awaited<ReturnType<typeof sourceUrl>>>();
	const url = source?.url ?? "";

	const [choices, setChoices] = useState<Variant[]>([]);
	const [message, setMessage] = useState("");
	const [selected, setSelected] = useState(0);
	const [saving, setSaving] = useState(false);
	const [busy, setBusy] = useState(false);

	useEffect(() => {
		sourceUrl()
			.then(setSource)
			.catch(() => setMessage("ポップアップから配信を選び直してください"));
	}, []);

	async function load() {
		setBusy(true);
		setMessage("");

		try {
			setChoices(await inspect(url));
		} catch {
			setMessage(
				"配信情報を取得できません。権限と配信形式を確認してください。",
			);
		} finally {
			setBusy(false);
		}
	}

	if (source?.tabId !== undefined) {
		return (
			<main className={styles.page}>
				<h1>メディア保存</h1>
				<strong>{new URL(url).hostname}</strong>
				<Watch origin={new URL(url).origin} tabId={source.tabId} />
			</main>
		);
	}

	return (
		<main className={styles.page}>
			<h1>メディア保存</h1>
			{url && <strong>{new URL(url).hostname}</strong>}
			{choices.length ? (
				<>
					<SelectInput
						aria-label="画質"
						disabled={saving}
						value={selected}
						onChange={(event) => setSelected(Number(event.currentTarget.value))}
					>
						{choices.map(({ title }, index) => (
							<option key={title} value={index}>
								{title}
							</option>
						))}
					</SelectInput>
					<Transfer
						url={url}
						variant={choices[selected]}
						onSaving={setSaving}
					/>
				</>
			) : (
				<Button disabled={!url || busy} onClick={() => void load()}>
					{busy ? "取得中…" : "配信情報を取得"}
				</Button>
			)}
			{message && <p role="alert">{message}</p>}
		</main>
	);
}
