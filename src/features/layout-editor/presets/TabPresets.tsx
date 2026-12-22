import { SelectInput } from "@ui/components/forms/SelectInput";
import { useEffect, useId, useState } from "react";
import { PresetList } from "./List";
import styles from "./TabPresets.module.css";
import { targets } from "./targets";

export function TabPresets({ disabled }: { disabled: boolean }) {
	const field = useId();
	const [tabs, setTabs] = useState<Awaited<ReturnType<typeof targets>>>();
	const [id, setId] = useState<string>();

	useEffect(() => {
		async function refresh() {
			try {
				setTabs(await targets());
			} catch {
				setTabs([]);
			}
		}

		void refresh();
		document.addEventListener("visibilitychange", refresh);

		return () => document.removeEventListener("visibilitychange", refresh);
	}, []);

	const target =
		tabs?.find((tab) => String(tab.tabId ?? tab.url) === id) ?? tabs?.[0];

	if (!target) {
		return (
			tabs && <p>対象ページでExtboxを開くと、そのタブの配置を選べます。</p>
		);
	}

	return (
		<>
			<label htmlFor={field} className={styles.target}>
				タブ・保存済みサイト
				<SelectInput
					id={field}
					value={target.tabId ?? target.url}
					onChange={(event) => setId(event.target.value)}
				>
					{tabs?.map((tab) => (
						<option key={tab.tabId ?? tab.url} value={tab.tabId ?? tab.url}>
							{tab.label}
						</option>
					))}
				</SelectInput>
			</label>
			<PresetList
				canDelete
				key={`${target.tabId}:${target.url}`}
				tabId={disabled ? undefined : target.tabId}
				url={target.url}
			/>
		</>
	);
}
