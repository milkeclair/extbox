import type { PanelProps } from "@extension/feature/panel";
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
	const visible = items.filter((item) => !filter || item.kind === filter);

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
							save={() =>
								run(stream ? openStream(item.url) : download(item.url, tabId))
							}
						/>
					);
				})}
			</div>
		</>
	);
}
