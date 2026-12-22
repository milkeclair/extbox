import { SelectInput } from "@ui/components/forms/SelectInput";
import { useEffect, useId, useState } from "react";
import { key } from "../app/presets/manual/key";
import { domains } from "./domains";
import { PresetList } from "./List";
import styles from "./SavedPresets.module.css";

function useDomains() {
	const [saved, setSaved] = useState<Awaited<ReturnType<typeof domains>>>();
	const [error, setError] = useState(false);

	useEffect(() => {
		async function refresh() {
			try {
				setSaved(await domains());
				setError(false);
			} catch {
				setError(true);
			}
		}

		function changed(changes: Record<string, unknown>) {
			for (const id of Object.keys(changes)) {
				if (id.startsWith(key("http"))) {
					void refresh();

					return;
				}
			}
		}

		void refresh();
		document.addEventListener("visibilitychange", refresh);
		browser.storage.onChanged.addListener(changed);

		return () => {
			document.removeEventListener("visibilitychange", refresh);
			browser.storage.onChanged.removeListener(changed);
		};
	}, []);

	return { saved, error };
}

export function SavedPresets({ disabled }: { disabled: boolean }) {
	const field = useId();
	const { saved, error } = useDomains();
	const [selected, setSelected] = useState("");
	const names = Array.from(saved?.keys() ?? []);
	const domain = saved?.has(selected) ? selected : names[0];

	if (error) {
		return <p role="alert">保存済みのサイトを読み込めません</p>;
	}

	if (!saved || !domain) {
		return saved ? (
			<p className={styles.target}>保存済みのプリセットはありません</p>
		) : null;
	}

	const sites = saved.get(domain) ?? [];

	return (
		<>
			<label htmlFor={field} className={styles.target}>
				保存済み
				<SelectInput
					id={field}
					value={domain}
					onChange={(event) => setSelected(event.target.value)}
				>
					{names.map((name) => (
						<option key={name} value={name}>
							{name}
						</option>
					))}
				</SelectInput>
			</label>
			{sites.map((site) => (
				<PresetList
					key={`${site.tabId}:${site.url}`}
					canDelete
					heading={sites.length > 1 ? site.origin : undefined}
					tabId={disabled ? undefined : site.tabId}
					url={site.url}
				/>
			))}
		</>
	);
}
