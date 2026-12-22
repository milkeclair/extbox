import { SelectInput } from "@ui/components/forms/SelectInput";
import { useEffect, useId, useState } from "react";
import { PresetList } from "./List";
import styles from "./TabPresets.module.css";

async function pages() {
	const tabs = await browser.tabs.query({ currentWindow: true });

	return tabs
		.sort((left, right) => (right.lastAccessed ?? 0) - (left.lastAccessed ?? 0))
		.flatMap(({ id, url, title }) => {
			if (id === undefined || !url || !/^https?:/.test(url)) {
				return [];
			}

			const { host, pathname } = new URL(url);

			return [{ tabId: id, url, label: `${host}${pathname} · ${title ?? id}` }];
		});
}

export function TabPresets() {
	const field = useId();
	const [tabs, setTabs] = useState<Awaited<ReturnType<typeof pages>>>();
	const [id, setId] = useState<number>();

	useEffect(() => {
		async function refresh() {
			try {
				setTabs(await pages());
			} catch {
				setTabs([]);
			}
		}

		void refresh();
		document.addEventListener("visibilitychange", refresh);

		return () => document.removeEventListener("visibilitychange", refresh);
	}, []);

	const target = tabs?.find((tab) => tab.tabId === id) ?? tabs?.[0];

	if (!target) {
		return (
			tabs && <p>対象ページでExtboxを開くと、そのタブの配置を選べます。</p>
		);
	}

	return (
		<>
			<label htmlFor={field} className={styles.target}>
				適用先のタブ
				<SelectInput
					id={field}
					value={target.tabId}
					onChange={(event) => setId(Number(event.target.value))}
				>
					{tabs?.map((tab) => (
						<option key={tab.tabId} value={tab.tabId}>
							{tab.label}
						</option>
					))}
				</SelectInput>
			</label>
			<PresetList
				key={`${target.tabId}:${target.url}`}
				tabId={target.tabId}
				url={target.url}
			/>
		</>
	);
}
