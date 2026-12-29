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

const options: { value: Media["kind"]; label: string }[] = [
	{ value: "video", label: labels.video },
	{ value: "image", label: labels.image },
	{ value: "audio", label: labels.audio },
	{ value: "subtitle", label: labels.subtitle },
];

function isStream(kind: Media["kind"]) {
	return kind === "hls" || kind === "dash";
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
	const groups = Map.groupBy<string, Media>(items, ({ kind }) =>
		isStream(kind) ? "video" : kind,
	);
	const first = options.find((option) => groups.has(option.value))?.value;
	const current = filter || first || "video";
	const visible = groups.get(current) ?? [];

	return (
		<>
			<Tabs
				label="種類"
				value={current}
				onChange={setFilter}
				options={options}
			/>
			<div className={styles.list} key={current}>
				{!visible.length && <p>メディアが見つかりません</p>}
				{visible.map((item) => {
					const stream = isStream(item.kind);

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
