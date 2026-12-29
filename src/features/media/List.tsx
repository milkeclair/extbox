import type { PanelProps } from "@extension/feature/panel";
import { Button } from "@ui/components/actions/Button";
import { Tabs } from "@ui/components/forms/Tabs";
import { useState } from "react";
import { Card } from "./Card";
import type { Media } from "./detect/collect";
import styles from "./Popup.module.css";
import { download } from "./save/download";
import { openStream } from "./save/open";

const labels = {
	image: "画像",
	video: "動画",
	audio: "音声",
	subtitle: "字幕",
	hls: "HLS",
	dash: "DASH",
};

function types(items: Media[]) {
	return [
		{ value: "", label: "すべて" },
		...Array.from(new Set(items.map((item) => item.kind)), (value) => ({
			value,
			label: labels[value],
		})),
	];
}

function toggle(selected: Set<string>, url: string) {
	const next = new Set(selected);

	if (next.has(url)) {
		next.delete(url);
	} else {
		next.add(url);
	}

	return next;
}

export function List({
	items,
	tabId,
	run,
}: {
	items: Media[];
	tabId: number;
	run: PanelProps["run"];
}) {
	const [filter, setFilter] = useState("");
	const [selected, setSelected] = useState(new Set<string>());

	const visible = items.filter((item) => !filter || item.kind === filter);
	const files = visible.filter(
		(item) => item.kind !== "hls" && item.kind !== "dash",
	);
	const chosen = files.filter((item) => selected.has(item.url));
	const all = chosen.length === files.length;

	function toggleAll() {
		setSelected(all ? new Set() : new Set(files.map((item) => item.url)));
	}

	async function save() {
		for (const file of chosen) {
			await download(file.url, tabId);
		}

		setSelected(new Set());
	}

	if (!items.length) {
		return <p>メディアが見つかりません</p>;
	}

	return (
		<>
			<Tabs
				label="種類"
				value={filter}
				onChange={setFilter}
				options={types(items)}
			/>
			<div className={styles.list} key={filter}>
				{visible.map((item) => {
					const stream = item.kind === "hls" || item.kind === "dash";

					return (
						<Card
							key={item.url}
							item={item}
							label={labels[item.kind]}
							selected={selected.has(item.url)}
							toggle={
								stream
									? undefined
									: () => setSelected(toggle(selected, item.url))
							}
							save={() =>
								run(stream ? openStream(item.url) : download(item.url, tabId))
							}
						/>
					);
				})}
			</div>
			{chosen.length > 0 && (
				<div className={styles.tools}>
					<Button onClick={toggleAll}>{all ? "選択解除" : "すべて選択"}</Button>
					<Button onClick={() => run(save())}>
						選択を保存 ({chosen.length})
					</Button>
				</div>
			)}
		</>
	);
}
